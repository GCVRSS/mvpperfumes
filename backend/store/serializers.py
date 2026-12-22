from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Coupon, Order, OrderItem, Product

User = get_user_model()


class ProductSerializer(serializers.ModelSerializer):
    brand = serializers.CharField(source="brand.name")
    on_sale = serializers.BooleanField(read_only=True)
    discount = serializers.IntegerField(read_only=True)
    price = serializers.FloatField()
    old_price = serializers.FloatField(allow_null=True)
    rating = serializers.FloatField()

    class Meta:
        model = Product
        fields = [
            "id", "slug", "name", "brand", "gender", "family", "concentration", "volume_ml",
            "price", "old_price", "on_sale", "discount", "tagline", "description",
            "notes_top", "notes_heart", "notes_base", "occasions", "images",
            "rating", "reviews", "stock", "is_new", "is_bestseller",
        ]


class UserSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="first_name")

    class Meta:
        model = User
        fields = ["id", "name", "email", "date_joined", "is_staff"]


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=80)
    email = serializers.EmailField()
    password = serializers.CharField(min_length=6, write_only=True)

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Já existe uma conta com este e-mail.")
        return value

    def create(self, data):
        return User.objects.create_user(
            username=data["email"], email=data["email"], password=data["password"], first_name=data["name"]
        )


class OrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    unit_price = serializers.FloatField()

    class Meta:
        model = OrderItem
        fields = ["product", "quantity", "unit_price"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    total = serializers.FloatField()
    shipping = serializers.FloatField()
    subtotal = serializers.FloatField()
    discount = serializers.FloatField()
    customer = serializers.CharField(source="user.first_name", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "status", "status_label", "total", "subtotal", "discount", "coupon_code", "shipping",
            "payment_method", "address", "created_at", "items", "customer",
        ]


class CouponSerializer(serializers.ModelSerializer):
    min_total = serializers.FloatField()
    personal = serializers.SerializerMethodField()

    class Meta:
        model = Coupon
        fields = ["code", "description", "percent", "min_total", "expires_at", "personal"]

    def get_personal(self, obj):
        return obj.user_id is not None
