from django.contrib import admin
from .models import Donor, Patient, BloodStock, DonationRequest, ContactMessage

# Register your models here.



admin.site.register(Donor)
admin.site.register(Patient)
admin.site.register(BloodStock)
admin.site.register(DonationRequest)

@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'phone', 'created_at')
    list_filter = ('created_at',)
    search_fields = ('name', 'email', 'message')