from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Donor, ContactMessage, DonationRequest, Notification


# 🧑 Donor added
@receiver(post_save, sender=Donor)
def donor_created(sender, instance, created, **kwargs):
    if created:
        Notification.objects.create(
            message=f"New Donor Added: {instance.name}"
        )


# 📩 Contact Query
@receiver(post_save, sender=ContactMessage)
def contact_created(sender, instance, created, **kwargs):
    if created:
        Notification.objects.create(
            message=f"New Contact Query from {instance.name}"
        )


# 🩸 Blood Request
@receiver(post_save, sender=DonationRequest)
def request_created(sender, instance, created, **kwargs):
    if created:
        Notification.objects.create(
            message=f"New Blood Request: {instance.blood_group} - {instance.city}"
        )