from django.urls import path

from . import admin_api, views

urlpatterns = [
    path("products/", views.products),
    path("products/<slug:slug>/", views.product_detail),
    path("brands/", views.brands),
    path("auth/register/", views.register),
    path("auth/login/", views.login),
    path("auth/logout/", views.logout),
    path("auth/me/", views.me),
    path("favorites/<slug:slug>/", views.toggle_favorite),
    path("orders/", views.orders),
    path("assistant/", views.assistant_chat),
    path("coupons/", views.my_coupons),
    path("coupons/validate/", views.validate_coupon),
    path("loyalty/", views.my_loyalty),
    path("loyalty/redeem/", views.redeem_points),
    # Painel do dono
    path("admin/dashboard/", admin_api.dashboard),
    path("admin/orders/", admin_api.orders),
    path("admin/orders/<int:pk>/", admin_api.order_update),
    path("admin/products/", admin_api.products),
    path("admin/products/<slug:slug>/", admin_api.product_update),
]
