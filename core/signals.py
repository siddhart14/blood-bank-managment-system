from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Donor, ContactMessage, DonationRequest, Notification

# ✅ NEW DONOR
@receiver(post_save, sender=Donor)
def donor_created(sender, instance, created, **kwargs):
    if created:
        Notification.objects.create(
            message=f"🩸 New Donor Added: {instance.name}"
        )

# ✅ NEW CONTACT QUERY
@receiver(post_save, sender=ContactMessage)
def contact_created(sender, instance, created, **kwargs):
    if created:
        Notification.objects.create(
            message=f"📩 New Contact Message from {instance.name}"
        )

# ✅ NEW BLOOD REQUEST
@receiver(post_save, sender=DonationRequest)
def request_created(sender, instance, created, **kwargs):
    if created:
        Notification.objects.create(
            message=f"🚑 New Blood Request: {instance.blood_group} ({instance.city})"
        )