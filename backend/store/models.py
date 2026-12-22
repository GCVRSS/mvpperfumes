from django.conf import settings
from django.db import models


class Brand(models.Model):
    name = models.CharField("nome", max_length=80, unique=True)
    slug = models.SlugField(unique=True)
    country = models.CharField("país", max_length=60, default="Emirados Árabes")

    class Meta:
        verbose_name = "marca"
        ordering = ["name"]

    def __str__(self):
        return self.name


class Product(models.Model):
    GENDERS = [("masculino", "Masculino"), ("feminino", "Feminino"), ("unissex", "Unissex")]

    slug = models.SlugField(unique=True)
    name = models.CharField("nome", max_length=120)
    brand = models.ForeignKey(Brand, on_delete=models.PROTECT, related_name="products")
    gender = models.CharField("gênero", max_length=12, choices=GENDERS)
    family = models.CharField("família olfativa", max_length=40)
    concentration = models.CharField("concentração", max_length=40, default="Eau de Parfum")
    volume_ml = models.PositiveIntegerField("volume (ml)", default=100)
    price = models.DecimalField("preço", max_digits=10, decimal_places=2)
    old_price = models.DecimalField("preço antigo", max_digits=10, decimal_places=2, null=True, blank=True)
    tagline = models.CharField("chamada", max_length=160, blank=True)
    description = models.TextField("descrição", blank=True)
    notes_top = models.JSONField("notas de saída", default=list)
    notes_heart = models.JSONField("notas de corpo", default=list)
    notes_base = models.JSONField("notas de fundo", default=list)
    occasions = models.JSONField("ocasiões", default=list)
    images = models.JSONField("imagens", default=list)
    rating = models.DecimalField("nota", max_digits=2, decimal_places=1, default=4.8)
    reviews = models.PositiveIntegerField("avaliações", default=0)
    stock = models.PositiveIntegerField("estoque", default=20)
    is_new = models.BooleanField("lançamento", default=False)
    is_bestseller = models.BooleanField("mais vendido", default=False)
    position = models.PositiveIntegerField("ordem", default=0)

    class Meta:
        verbose_name = "produto"
        ordering = ["position", "id"]

    def __str__(self):
        return f"{self.brand} {self.name}"

    @property
    def on_sale(self):
        return bool(self.old_price and self.old_price > self.price)

    @property
    def discount(self):
        if not self.on_sale:
            return 0
        return round(100 - float(self.price) / float(self.old_price) * 100)


class Order(models.Model):
    STATUS = [
        ("pago", "Pagamento aprovado"),
        ("separando", "Em separação"),
        ("enviado", "Enviado"),
        ("entregue", "Entregue"),
        ("cancelado", "Cancelado"),
    ]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="orders")
    status = models.CharField(max_length=12, choices=STATUS, default="pago")
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    payment_method = models.CharField(max_length=20, default="pix")
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    coupon_code = models.CharField(max_length=30, blank=True)
    address = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "pedido"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Pedido #{self.pk:05d}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        verbose_name = "item do pedido"


class Favorite(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)

    class Meta:
        unique_together = ("user", "product")


class Coupon(models.Model):
    code = models.CharField("código", max_length=30, unique=True)
    description = models.CharField("descrição", max_length=140)
    percent = models.PositiveIntegerField("desconto (%)")
    min_total = models.DecimalField("pedido mínimo", max_digits=10, decimal_places=2, default=0)
    active = models.BooleanField("ativo", default=True)
    expires_at = models.DateField("válido até", null=True, blank=True)
    # Cupom pessoal (ex.: resgate de pontos). Vazio = vale para todos.
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.CASCADE, related_name="coupons")
    used = models.BooleanField("usado", default=False)

    class Meta:
        verbose_name = "cupom"
        ordering = ["-percent"]

    def __str__(self):
        return self.code


class Redemption(models.Model):
    """Pontos de fidelidade trocados por um cupom pessoal."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="redemptions")
    points = models.PositiveIntegerField()
    coupon = models.OneToOneField(Coupon, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
