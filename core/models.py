from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator


# ================= DONOR ================= #

class Donor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True)
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=15)
    blood_group = models.CharField(max_length=5)
    age = models.IntegerField()
    city = models.CharField(max_length=100)
    address = models.TextField()
    last_donation = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    units = models.IntegerField(default=0)
    

    def __str__(self):
        return self.name


# ================= PATIENT ================= #


class Patient(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)  # remove null/blank
    BLOOD_CHOICES = [
        ('A+', 'A+'), ('A-', 'A-'),
        ('B+', 'B+'), ('B-', 'B-'),
        ('O+', 'O+'), ('O-', 'O-'),
        ('AB+', 'AB+'), ('AB-', 'AB-'),
    ]
    name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=15)
    blood_group = models.CharField(max_length=5, choices=BLOOD_CHOICES)
    age = models.IntegerField()
    city = models.CharField(max_length=100)
    address = models.TextField()
    status = models.CharField(max_length=20, default="Pending")

    def __str__(self):
        return self.name

# ================= BLOOD STOCK ================= #

class BloodStock(models.Model):

    BLOOD_GROUPS = [
        ('A+', 'A+'),
        ('A-', 'A-'),
        ('B+', 'B+'),
        ('B-', 'B-'),
        ('AB+', 'AB+'),
        ('AB-', 'AB-'),
        ('O+', 'O+'),
        ('O-', 'O-'),
    ]

    blood_group = models.CharField(max_length=5, choices=BLOOD_GROUPS)
    units = models.IntegerField(default=0,validators=[MinValueValidator(0)])
    last_updated = models.DateTimeField(auto_now=True)
    status = models.BooleanField(default=True)

    def __str__(self):
        return self.blood_group


# ================= DONATION REQUEST ================= #

class DonationRequest(models.Model):

    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('Approved', 'Approved'),
        ('Rejected', 'Rejected'),
        ('Completed', 'Completed'),
    ]

    PRIORITY_CHOICES = [
        ('Low', 'Low'),
        ('Medium', 'Medium'),
        ('High', 'High'),
    ]

    BLOOD_CHOICES = [
        ('A+', 'A+'), ('A-', 'A-'),
        ('B+', 'B+'), ('B-', 'B-'),
        ('O+', 'O+'), ('O-', 'O-'),
        ('AB+', 'AB+'), ('AB-', 'AB-'),
    ]

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE)
    donor = models.ForeignKey(Donor, on_delete=models.SET_NULL, null=True, blank=True)

    blood_group = models.CharField(max_length=5, choices=BLOOD_CHOICES)
    city = models.CharField(max_length=100)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending")
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='Medium')

    units_required = models.IntegerField()
    contact_number = models.CharField(max_length=15)
    delivery_date = models.DateField()

    hospital_name = models.CharField(max_length=150, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    

    def __str__(self):
        return f"{self.patient.name} - {self.blood_group}"

    class Meta:
        ordering = ['-created_at']

    
class ContactMessage(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.email}"
    
    
    
class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    message = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)
    
