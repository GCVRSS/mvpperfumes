"""API do painel do dono da loja (só para contas de equipe, is_staff)."""
from collections import Counter, defaultdict
from datetime import timedelta
from decimal import Decimal
from itertools import combinations

from django.contrib.auth import get_user_model
from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .models import Order, OrderItem, Product
from .serializers import OrderSerializer

WEEKDAYS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]
PAY = {"pix": "Pix", "cartao": "Cartão"}


def _brl(v):
    s = f"{float(v):,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {s}"


def _n(x):
    """Número no formato brasileiro (vírgula decimal)."""
    return f"{x}".replace(".", ",")


def _pct(new, old):
    if not old:
        return None
    return round((float(new) - float(old)) / float(old) * 100, 1)


def _period(days):
    end = timezone.now()
    start = end - timedelta(days=days)
    prev = start - timedelta(days=days)
    return start, end, prev


def _kpis(orders):
    revenue = sum((o.total for o in orders), Decimal("0"))
    n = len(orders)
    items = sum(i.quantity for o in orders for i in o.items.all())
    customers = len({o.user_id for o in orders})
    return {
        "revenue": float(revenue),
        "orders": n,
        "avg_ticket": float(revenue / n) if n else 0,
        "items": items,
        "items_per_order": round(items / n, 2) if n else 0,
        "customers": customers,
    }


@api_view(["GET"])
@permission_classes([IsAdminUser])
def dashboard(request):
    days = max(1, min(int(request.query_params.get("days", 30)), 365))
    start, end, prev = _period(days)
    base = Order.objects.exclude(status="cancelado").prefetch_related("items__product__brand")
    cur = list(base.filter(created_at__gte=start, created_at__lte=end))
    old = list(base.filter(created_at__gte=prev, created_at__lt=start))
    k, kp = _kpis(cur), _kpis(old)
    kpis = {key: {"value": k[key], "delta": _pct(k[key], kp[key])} for key in k}

    # Série diária
    tz = timezone.get_current_timezone()
    by_day = defaultdict(lambda: {"revenue": 0.0, "orders": 0})
    for o in cur:
        d = o.created_at.astimezone(tz).date()
        by_day[d]["revenue"] += float(o.total)
        by_day[d]["orders"] += 1
    today = timezone.localdate()
    series = []
    for i in range(days - 1, -1, -1):
        d = today - timedelta(days=i)
        series.append({"date": d.isoformat(), **by_day[d]})

    # Ranking de produtos
    qty, rev, ords = Counter(), Counter(), Counter()
    prods = {}
    baskets = []
    for o in cur:
        basket = set()
        for it in o.items.all():
            p = it.product
            prods[p.pk] = p
            qty[p.pk] += it.quantity
            rev[p.pk] += float(it.unit_price) * it.quantity
            ords[p.pk] += 1
            basket.add(p.pk)
        baskets.append(basket)
    total_qty = sum(qty.values()) or 1
    top = []
    for pk, q in qty.most_common(8):
        p = prods[pk]
        top.append({
            "slug": p.slug, "name": p.name, "brand": p.brand.name, "image": p.images[0] if p.images else "",
            "qty": q, "revenue": rev[pk], "orders": ords[pk], "share": round(q / total_qty * 100, 1),
            "stock": p.stock, "price": float(p.price),
        })

    # Famílias, marcas, pagamento, gênero
    fam, brand, gender = Counter(), Counter(), Counter()
    for pk, q in qty.items():
        p = prods[pk]
        fam[p.family] += rev[pk]
        brand[p.brand.name] += rev[pk]
        gender[p.gender] += rev[pk]
    total_rev = sum(rev.values()) or 1
    split = lambda c: [{"label": key, "value": v, "share": round(v / total_rev * 100, 1)} for key, v in c.most_common()]
    pay = Counter(o.payment_method for o in cur)
    payments = [{"label": PAY.get(m, m), "orders": n, "share": round(n / (len(cur) or 1) * 100, 1)} for m, n in pay.most_common()]

    weekday = Counter()
    for o in cur:
        weekday[o.created_at.astimezone(tz).weekday()] += float(o.total)
    weekdays = [{"label": WEEKDAYS[i][:3], "value": weekday[i]} for i in range(7)]

    # Comprados juntos
    pairs = Counter()
    for b in baskets:
        for a, c in combinations(sorted(b), 2):
            pairs[(a, c)] += 1

    # Estoque: dias de cobertura no ritmo atual
    all_products = list(Product.objects.select_related("brand"))
    stock = []
    for p in all_products:
        per_day = qty[p.pk] / days
        cover = round(p.stock / per_day) if per_day else None
        stock.append({
            "slug": p.slug, "name": p.name, "brand": p.brand.name, "image": p.images[0] if p.images else "",
            "stock": p.stock, "sold": qty[p.pk], "cover_days": cover, "price": float(p.price),
            "status": "critico" if p.stock <= 5 or (cover is not None and cover <= 7)
            else "atencao" if p.stock <= 12 or (cover is not None and cover <= 15) else "ok",
        })
    stock.sort(key=lambda s: (s["cover_days"] if s["cover_days"] is not None else 9999, s["stock"]))

    insights = _insights(cur, k, kp, top, prods, all_products, pairs, fam, payments, weekday, stock, days)

    new_customers = get_user_model().objects.filter(date_joined__gte=start, is_staff=False).count()
    return Response({
        "days": days,
        "kpis": kpis,
        "new_customers": new_customers,
        "series": series,
        "top_products": top,
        "families": split(fam),
        "brands": split(brand),
        "genders": split(gender),
        "payments": payments,
        "weekdays": weekdays,
        "stock_alerts": [s for s in stock if s["status"] != "ok"][:6],
        "insights": insights,
        "recent_orders": OrderSerializer(cur[:6] if cur else [], many=True).data,
        "pending": Order.objects.filter(status__in=["pago", "separando"]).count(),
    })


def _insights(cur, k, kp, top, prods, all_products, pairs, fam, payments, weekday, stock, days):
    """Frases curtas que explicam o porquê dos números."""
    out = []
    if not cur:
        return [{"kind": "info", "title": "Sem vendas no período", "text": "Ainda não há pedidos nesse intervalo."}]

    avg_price = sum(float(p.price) for p in all_products) / len(all_products)
    if top:
        t = top[0]
        p = next(x for x in all_products if x.slug == t["slug"])
        why = []
        if p.on_sale:
            why.append(f"está com {p.discount}% de desconto")
        if float(p.price) < avg_price:
            why.append(f"custa {round((1 - float(p.price) / avg_price) * 100)}% menos que a média da loja")
        if p.rating >= 4.8:
            why.append(f"tem nota {_n(p.rating)} com {p.reviews:,} avaliações".replace(",", "."))
        if p.is_bestseller:
            why.append("é um dos perfumes árabes mais virais nas redes")
        out.append({
            "kind": "star",
            "title": f"{p.name} é o campeão: {t['qty']} unidades",
            "text": (f"Responde por {_n(t['share'])}% das unidades vendidas. Por quê: " + ", ".join(why) + ".") if why
            else f"Responde por {_n(t['share'])}% das unidades vendidas.",
        })

    if pairs:
        (a, b), n = pairs.most_common(1)[0]
        pa, pb = prods[a], prods[b]
        out.append({
            "kind": "combo",
            "title": f"{pa.name} + {pb.name} saem juntos",
            "text": f"Apareceram no mesmo pedido {n} vezes. Vale montar um kit com os dois e um pequeno desconto.",
        })

    d = _pct(k["avg_ticket"], kp["avg_ticket"])
    if d is not None:
        sobe = d >= 0
        out.append({
            "kind": "up" if sobe else "down",
            "title": f"Ticket médio {'subiu' if sobe else 'caiu'} {_n(abs(d))}%",
            "text": f"Agora em {_brl(k['avg_ticket'])}, com {_n(k['items_per_order'])} itens por pedido. "
            + ("Clientes estão levando mais de um frasco: o frete grátis acima de R$ 299 está funcionando."
               if sobe else "Experimente um combo ou brinde para pedidos acima de R$ 400."),
        })

    if weekday:
        best = max(weekday, key=weekday.get)
        share = round(weekday[best] / sum(weekday.values()) * 100)
        out.append({
            "kind": "calendar",
            "title": f"{WEEKDAYS[best].capitalize()} é o dia mais forte",
            "text": f"Concentra {share}% do faturamento. Programe posts e campanhas para a véspera.",
        })

    if fam:
        f, v = fam.most_common(1)[0]
        out.append({
            "kind": "drop",
            "title": f"Família {f} lidera em faturamento",
            "text": f"{round(v / sum(fam.values()) * 100)}% da receita. Priorize reposição e lançamentos desse estilo.",
        })

    crit = [s for s in stock if s["status"] == "critico"]
    if crit:
        s = crit[0]
        cover = f"acaba em cerca de {s['cover_days']} dias" if s["cover_days"] is not None else "está quase no fim"
        out.append({
            "kind": "alert",
            "title": f"Repor {s['name']} já",
            "text": f"Restam {s['stock']} unidades e, no ritmo atual, {cover}. "
            + (f"Mais {len(crit) - 1} produto(s) também em nível crítico." if len(crit) > 1 else ""),
        })

    if payments and payments[0]["label"] == "Pix":
        out.append({
            "kind": "pix",
            "title": f"Pix é {_n(payments[0]['share'])}% dos pedidos",
            "text": "Os 5% de desconto no Pix puxam a escolha e reduzem a taxa de cartão.",
        })
    return out


@api_view(["GET"])
@permission_classes([IsAdminUser])
def orders(request):
    qs = Order.objects.select_related("user").prefetch_related("items__product__brand")
    st = request.query_params.get("status")
    if st:
        qs = qs.filter(status=st)
    counts = dict(Order.objects.values_list("status").annotate(n=Count("id")))
    return Response({"counts": counts, "results": OrderSerializer(qs[:60], many=True).data})


@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def order_update(request, pk):
    o = Order.objects.filter(pk=pk).first()
    if not o:
        return Response(status=404)
    st = request.data.get("status")
    if st not in dict(Order.STATUS):
        return Response({"detail": "Status inválido."}, status=400)
    o.status = st
    o.save(update_fields=["status"])
    return Response(OrderSerializer(o).data)


@api_view(["GET"])
@permission_classes([IsAdminUser])
def products(request):
    since = timezone.now() - timedelta(days=30)
    sold = dict(
        OrderItem.objects.filter(order__created_at__gte=since).exclude(order__status="cancelado")
        .values_list("product_id").annotate(q=Sum("quantity"))
    )
    out = []
    for p in Product.objects.select_related("brand"):
        out.append({
            "slug": p.slug, "name": p.name, "brand": p.brand.name, "image": p.images[0] if p.images else "",
            "price": float(p.price), "old_price": float(p.old_price) if p.old_price else None,
            "stock": p.stock, "sold_30d": sold.get(p.pk, 0),
        })
    return Response(out)


@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def product_update(request, slug):
    p = Product.objects.filter(slug=slug).first()
    if not p:
        return Response(status=404)
    d = request.data
    if "stock" in d:
        p.stock = max(0, int(d["stock"]))
    if "price" in d:
        p.price = Decimal(str(d["price"]))
    if "old_price" in d:
        p.old_price = Decimal(str(d["old_price"])) if d["old_price"] else None
    p.save()
    return Response({"slug": p.slug, "stock": p.stock, "price": float(p.price), "old_price": float(p.old_price) if p.old_price else None})
