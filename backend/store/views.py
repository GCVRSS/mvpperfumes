from decimal import ROUND_HALF_UP, Decimal

from django.contrib.auth import authenticate
from django.db import transaction
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

import secrets

from django.db.models import Q
from django.utils import timezone

from . import assistant, loyalty
from .models import Brand, Coupon, Favorite, Order, OrderItem, Product, Redemption
from .serializers import CouponSerializer, OrderSerializer, ProductSerializer, RegisterSerializer, UserSerializer

FREE_SHIPPING_FROM = Decimal("299")
SHIPPING = Decimal("24.90")
CENT = Decimal("0.01")


@api_view(["GET"])
def products(request):
    qs = Product.objects.select_related("brand")
    p = request.query_params
    if p.get("gender"):
        qs = qs.filter(gender=p["gender"])
    if p.get("brand"):
        qs = qs.filter(brand__slug=p["brand"])
    if p.get("family"):
        qs = qs.filter(family__iexact=p["family"])
    if p.get("q"):
        qs = qs.filter(name__icontains=p["q"]) | qs.filter(brand__name__icontains=p["q"])
    if p.get("promo") == "1":
        qs = [x for x in qs if x.on_sale]
    sort = p.get("sort")
    items = list(qs)
    if sort == "price_asc":
        items.sort(key=lambda x: x.price)
    elif sort == "price_desc":
        items.sort(key=lambda x: -x.price)
    elif sort == "discount":
        items.sort(key=lambda x: -x.discount)
    elif sort == "rating":
        items.sort(key=lambda x: (-x.rating, -x.reviews))
    return Response(ProductSerializer(items, many=True).data)


@api_view(["GET"])
def product_detail(request, slug):
    try:
        prod = Product.objects.select_related("brand").get(slug=slug)
    except Product.DoesNotExist:
        return Response({"detail": "Produto não encontrado."}, status=404)
    related = Product.objects.select_related("brand").filter(family=prod.family).exclude(pk=prod.pk)[:4]
    if related.count() < 4:
        related = Product.objects.select_related("brand").filter(gender=prod.gender).exclude(pk=prod.pk)[:4]
    data = ProductSerializer(prod).data
    data["related"] = ProductSerializer(related, many=True).data
    return Response(data)


@api_view(["GET"])
def brands(request):
    return Response([{"name": b.name, "slug": b.slug, "country": b.country} for b in Brand.objects.all()])


def _auth_payload(user):
    token, _ = Token.objects.get_or_create(user=user)
    return {"token": token.key, "user": UserSerializer(user).data}


@api_view(["POST"])
def register(request):
    s = RegisterSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    user = s.save()
    return Response(_auth_payload(user), status=201)


@api_view(["POST"])
def login(request):
    email = (request.data.get("email") or "").lower()
    user = authenticate(username=email, password=request.data.get("password") or "")
    if not user:
        return Response({"detail": "E-mail ou senha incorretos."}, status=400)
    return Response(_auth_payload(user))


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout(request):
    Token.objects.filter(user=request.user).delete()
    return Response(status=204)


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user
    if request.method == "PATCH" and request.data.get("name"):
        user.first_name = request.data["name"][:80]
        user.save(update_fields=["first_name"])
    data = UserSerializer(user).data
    data["favorites"] = list(user.favorites.values_list("product__slug", flat=True))
    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def toggle_favorite(request, slug):
    prod = Product.objects.filter(slug=slug).first()
    if not prod:
        return Response(status=404)
    fav, created = Favorite.objects.get_or_create(user=request.user, product=prod)
    if not created:
        fav.delete()
    return Response({"favorite": created})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def orders(request):
    if request.method == "GET":
        qs = request.user.orders.prefetch_related("items__product__brand")
        return Response(OrderSerializer(qs, many=True).data)

    items = request.data.get("items") or []
    if not items:
        return Response({"detail": "Carrinho vazio."}, status=400)
    with transaction.atomic():
        order = Order.objects.create(
            user=request.user,
            address=request.data.get("address") or {},
            payment_method=request.data.get("payment_method") or "pix",
        )
        subtotal = Decimal("0")
        for it in items:
            prod = Product.objects.select_for_update().filter(slug=it.get("slug")).first()
            qty = max(1, int(it.get("quantity") or 1))
            if not prod:
                continue
            if prod.stock < qty:
                transaction.set_rollback(True)
                return Response({"detail": f"Estoque insuficiente para {prod.name}."}, status=400)
            prod.stock -= qty
            prod.save(update_fields=["stock"])
            OrderItem.objects.create(order=order, product=prod, quantity=qty, unit_price=prod.price)
            subtotal += prod.price * qty
        total = subtotal
        code = (request.data.get("coupon") or "").strip().upper()
        if code:
            coupon, err = _find_coupon(request.user, code, subtotal)
            if err:
                transaction.set_rollback(True)
                return Response({"detail": err}, status=400)
            order.coupon_code = coupon.code
            order.discount = (subtotal * coupon.percent / 100).quantize(CENT, rounding=ROUND_HALF_UP)
            total -= order.discount
            if coupon.user_id:
                coupon.used = True
                coupon.save(update_fields=["used"])
        if order.payment_method == "pix":
            total = (total * Decimal("0.95")).quantize(CENT, rounding=ROUND_HALF_UP)
        order.subtotal = subtotal
        order.shipping = Decimal("0") if total >= FREE_SHIPPING_FROM else SHIPPING
        order.total = total + order.shipping
        order.save()
    return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


@api_view(["POST"])
def assistant_chat(request):
    msg = (request.data.get("message") or "").strip()[:500]
    if not msg:
        return Response({"detail": "Mensagem vazia."}, status=400)
    result = assistant.answer(msg, (request.data.get("context") or "")[:300])
    result["products"] = ProductSerializer(result["products"], many=True).data
    return Response(result)


def _find_coupon(user, code, subtotal):
    c = Coupon.objects.filter(code__iexact=code, active=True).filter(Q(user__isnull=True) | Q(user=user)).first()
    if not c or c.used:
        return None, "Cupom inválido ou já utilizado."
    if c.expires_at and c.expires_at < timezone.localdate():
        return None, "Este cupom expirou."
    if subtotal < c.min_total:
        return None, f"Este cupom vale para pedidos a partir de R$ {c.min_total:.0f}."
    if c.code == "ESSENZA10" and user.orders.exclude(status="cancelado").exists():
        return None, "O ESSENZA10 é só para a primeira compra."
    return c, None


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_coupons(request):
    qs = Coupon.objects.filter(active=True, used=False).filter(Q(user__isnull=True) | Q(user=request.user))
    data = CouponSerializer(qs, many=True).data
    first_done = request.user.orders.exclude(status="cancelado").exists()
    for d in data:
        d["available"] = not (d["code"] == "ESSENZA10" and first_done)
    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def validate_coupon(request):
    subtotal = Decimal(str(request.data.get("subtotal") or 0))
    c, err = _find_coupon(request.user, (request.data.get("code") or "").strip(), subtotal)
    if err:
        return Response({"detail": err}, status=400)
    return Response({"code": c.code, "percent": c.percent, "description": c.description})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_loyalty(request):
    data = loyalty.summary(request.user)
    data["history"] = [
        {"label": f"Pedido #{o.pk:05d}", "points": int(o.total), "date": o.created_at}
        for o in request.user.orders.exclude(status="cancelado")[:10]
    ] + [
        {"label": f"Resgate {r.coupon.code}", "points": -r.points, "date": r.created_at}
        for r in request.user.redemptions.select_related("coupon")
    ]
    data["history"].sort(key=lambda h: h["date"], reverse=True)
    return Response(data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def redeem_points(request):
    s = loyalty.summary(request.user)
    if s["available"] < loyalty.REDEEM_POINTS:
        return Response({"detail": f"Você precisa de {loyalty.REDEEM_POINTS} pontos para resgatar."}, status=400)
    with transaction.atomic():
        coupon = Coupon.objects.create(
            code=f"PTS{secrets.token_hex(3).upper()}",
            description=f"Resgate de {loyalty.REDEEM_POINTS} pontos",
            percent=loyalty.REDEEM_PERCENT,
            user=request.user,
        )
        Redemption.objects.create(user=request.user, points=loyalty.REDEEM_POINTS, coupon=coupon)
    return Response(CouponSerializer(coupon).data, status=201)
