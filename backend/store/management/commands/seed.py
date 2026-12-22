import json
import random
from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from store.models import Brand, Coupon, Order, OrderItem, Product, Redemption

DATA = Path(__file__).resolve().parents[2] / "data" / "products.json"
DEMO_DOMAIN = "cliente.essenza.test"  # clientes fictícios do histórico de vendas
NAMES = [
    "Ana Souza", "Bruno Lima", "Carla Mendes", "Diego Rocha", "Eduarda Alves", "Felipe Costa", "Gabriela Nunes",
    "Henrique Dias", "Isabela Martins", "João Pedro", "Karina Lopes", "Lucas Ferreira", "Mariana Ribeiro",
    "Nicolas Araújo", "Olívia Castro", "Paulo Henrique", "Rafaela Gomes", "Samuel Pires", "Tatiana Freitas",
    "Vinícius Barros", "Yasmin Cardoso", "Leonardo Melo", "Beatriz Teixeira", "Rodrigo Moura", "Camila Duarte",
    "Thiago Santana", "Larissa Pinto", "Gustavo Reis", "Fernanda Vieira", "Matheus Correia",
]
CITIES = [("São Paulo", "SP"), ("Campinas", "SP"), ("Rio de Janeiro", "RJ"), ("Belo Horizonte", "MG"),
          ("Curitiba", "PR"), ("Porto Alegre", "RS"), ("Salvador", "BA"), ("Recife", "PE"), ("Goiânia", "GO")]
CENT = Decimal("0.01")

# estoque final de demonstração: alguns produtos em alerta para o painel mostrar
STOCK = {"khamrah": 4, "club-de-nuit-intense-man": 6, "yara": 9, "9pm-night-out": 11, "asad-elixir": 14}


class Command(BaseCommand):
    help = "Carrega o catálogo, cupons, contas de demonstração e 90 dias de vendas fictícias."

    def add_arguments(self, parser):
        parser.add_argument("--sem-vendas", action="store_true", help="Não gera o histórico de vendas.")

    @transaction.atomic
    def handle(self, *args, **opts):
        items = json.loads(DATA.read_text(encoding="utf-8"))
        for pos, it in enumerate(items):
            brand, _ = Brand.objects.get_or_create(name=it["brand"], defaults={"slug": slugify(it["brand"])})
            fields = {k: v for k, v in it.items() if k not in ("brand", "slug")}
            Product.objects.update_or_create(slug=it["slug"], defaults={**fields, "brand": brand, "position": pos})
        self.stdout.write(self.style.SUCCESS(f"{len(items)} perfumes carregados."))

        for code, desc, pct, mn, days in [
            ("ESSENZA10", "10% off na primeira compra", 10, 0, None),
            ("ORIENTE15", "15% off em pedidos acima de R$ 500", 15, 500, 60),
            ("FRETEVIP", "5% off em qualquer pedido", 5, 0, 30),
        ]:
            Coupon.objects.update_or_create(code=code, defaults={
                "description": desc, "percent": pct, "min_total": mn, "active": True,
                "expires_at": date.today() + timedelta(days=days) if days else None,
            })

        User = get_user_model()
        owner, created = User.objects.get_or_create(
            username="dono@essenza.test",
            defaults={"email": "dono@essenza.test", "first_name": "Dono da Loja", "is_staff": True, "is_superuser": True},
        )
        if created:
            owner.set_password("essenza123")
            owner.save()
        demo, created = User.objects.get_or_create(
            username="demo@essenza.test", defaults={"email": "demo@essenza.test", "first_name": "Cliente Demo"}
        )
        if created:
            demo.set_password("essenza123")
            demo.save()
        self.stdout.write("Contas: dono@essenza.test e demo@essenza.test (senha essenza123)")

        if not opts["sem_vendas"]:
            self._sales(demo)

    def _sales(self, demo):
        User = get_user_model()
        rnd = random.Random(42)
        User.objects.filter(username__endswith=DEMO_DOMAIN).delete()
        Order.objects.filter(user=demo).delete()
        # volta o cliente demo ao estado da apresentação (sem resgates feitos em testes)
        Redemption.objects.filter(user=demo).delete()
        Coupon.objects.filter(user=demo).delete()

        now = timezone.now()
        customers = []
        for i, name in enumerate(NAMES):
            u = User.objects.create_user(
                f"{slugify(name)}@{DEMO_DOMAIN}", f"{slugify(name)}@{DEMO_DOMAIN}", None, first_name=name
            )
            User.objects.filter(pk=u.pk).update(date_joined=now - timedelta(days=rnd.randint(1, 120)))
            customers.append(u)

        products = list(Product.objects.all())
        # popularidade: mais vendidos, promoções e avaliações pesam mais
        weights = [
            (3.2 if p.is_bestseller else 1) * (1.6 if p.on_sale else 1) * (0.6 + float(p.rating) - 4.4) * (1 + p.reviews / 3000)
            for p in products
        ]
        n_orders = 0
        for day in range(90, -1, -1):
            d = now - timedelta(days=day)
            weekend = d.weekday() >= 4  # sexta a domingo vendem mais
            growth = 1 + (90 - day) / 180  # loja crescendo
            for _ in range(int(rnd.gauss(4.2 if weekend else 2.8, 1.1) * growth)):
                user = rnd.choice(customers)
                created = d.replace(hour=rnd.choice([9, 11, 12, 13, 15, 18, 19, 20, 21, 22]), minute=rnd.randint(0, 59))
                self._order(rnd, user, created, products, weights, day)
                n_orders += 1
        for day in (75, 40, 12):  # garante histórico do cliente demo
            self._order(rnd, demo, now - timedelta(days=day, hours=3), products, weights, day)
            n_orders += 1

        for slug, st in STOCK.items():
            Product.objects.filter(slug=slug).update(stock=st)
        self.stdout.write(self.style.SUCCESS(f"{n_orders} pedidos de demonstração gerados (90 dias)."))

    def _order(self, rnd, user, created, products, weights, age_days):
        n_items = rnd.choices([1, 2, 3], [62, 30, 8])[0]
        picks = set(rnd.choices(range(len(products)), weights, k=n_items))
        # par que costuma sair junto, para o painel ter o que explicar
        names = {products[i].slug for i in picks}
        if "khamrah" in names and rnd.random() < 0.45:
            picks.add(next(i for i, p in enumerate(products) if p.slug == "yara"))
        pay = "pix" if rnd.random() < 0.63 else "cartao"
        status = (
            "entregue" if age_days > 8 else "enviado" if age_days > 3 else "separando" if age_days > 0 else "pago"
        )
        if rnd.random() < 0.03:
            status = "cancelado"
        city, uf = rnd.choice(CITIES)
        o = Order.objects.create(user=user, status=status, payment_method=pay, address={"cidade": city, "uf": uf})
        subtotal = Decimal("0")
        for i in picks:
            p = products[i]
            q = 2 if rnd.random() < 0.08 else 1
            OrderItem.objects.create(order=o, product=p, quantity=q, unit_price=p.price)
            subtotal += p.price * q
        total = subtotal
        if rnd.random() < 0.15:
            o.coupon_code = "FRETEVIP"
            o.discount = (subtotal * Decimal("0.05")).quantize(CENT, rounding=ROUND_HALF_UP)
            total -= o.discount
        if pay == "pix":
            total = (total * Decimal("0.95")).quantize(CENT, rounding=ROUND_HALF_UP)
        o.subtotal = subtotal
        o.shipping = Decimal("0") if total >= 299 else Decimal("24.90")
        o.total = total + o.shipping
        o.save()
        Order.objects.filter(pk=o.pk).update(created_at=created)
