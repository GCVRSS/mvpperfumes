from django.contrib import admin

from .models import Brand, Coupon, Order, OrderItem, Product


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ["name", "country"]
    prepopulated_fields = {"slug": ["name"]}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["name", "brand", "gender", "family", "price", "old_price", "stock", "is_new", "is_bestseller"]
    list_filter = ["brand", "gender", "family", "is_new", "is_bestseller"]
    list_editable = ["price", "old_price", "stock"]
    search_fields = ["name", "brand__name"]
    prepopulated_fields = {"slug": ["name"]}


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["__str__", "user", "status", "total", "created_at"]
    list_filter = ["status"]
    inlines = [OrderItemInline]


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ["code", "percent", "min_total", "active", "expires_at", "user", "used"]
    list_filter = ["active", "used"]
