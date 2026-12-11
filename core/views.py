from django.shortcuts import render, redirect,  get_object_or_404
from .models import Donor, Patient, BloodStock, DonationRequest, ContactMessage, Notification
from .forms import DonorForm
import json
from django.http import JsonResponse
from django.db.models import Sum
from django.contrib.auth.decorators import login_required
from django.views.decorators.csrf import csrf_exempt
from django.contrib import messages
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.models import User
from django.core.paginator import Paginator
from django.core.mail import send_mail
from django.conf import settings
from django.http import HttpResponse
from django.contrib.auth import authenticate, login, logout
from datetime import date, timedelta
from django.contrib.auth.decorators import user_passes_test
from openpyxl import Workbook
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from django.views.decorators.cache import never_cache






# ================= ADMIN ================= #


def admin_only(user):
    return user.is_superuser

@never_cache
@user_passes_test(admin_only, login_url='login')
def dashboard(request):

    donors_list = Donor.objects.all().order_by('-created_at')
    recent_donors = Donor.objects.order_by('-created_at')[:5]
    blood_stocks = BloodStock.objects.all()
    contact_messages = ContactMessage.objects.all().order_by('-created_at')
    requests = DonationRequest.objects.all().order_by('-created_at')
    report_requests = DonationRequest.objects.all().order_by('-created_at')


    total_groups = blood_stocks.count()
    active_groups = blood_stocks.filter(units__gt=0).count()
    inactive_groups = blood_stocks.filter(units=0).count()
    low_stock = blood_stocks.filter(units__lt=10).count()

    paginator = Paginator(donors_list, 5)
    page_number = request.GET.get('page')
    donors = paginator.get_page(page_number)
    
    city = request.GET.get('city')
    blood_group = request.GET.get('blood_group')
    status = request.GET.get('status')

    
    if city:
        requests = requests.filter(city__icontains=city)

    if blood_group:
        requests = requests.filter(blood_group=blood_group)

    if status:
        requests = requests.filter(status=status)

    context = {
        'total_donors': Donor.objects.count(),
        'total_patients': Patient.objects.count(),
    
        'total_enquiries': ContactMessage.objects.count(),  
        'total_requests': DonationRequest.objects.count(),

        'blood_stocks': blood_stocks,
        'recent_donors': recent_donors,

        'total_groups': total_groups,
        'active_groups': active_groups,
        'inactive_groups': inactive_groups,
        'low_stock': low_stock,

        'donors': donors,
        'contact_messages': contact_messages,
        'requests': requests,
        'report_requests': report_requests,
    }

    return render(request, 'dashboard.html', context)


# ================= HOME ================= #
def home(request):

    blood_groups = BloodStock.objects.filter(units__gt=0)
    
    # Real-time search dropdown data based on available donors
    donor_cities = Donor.objects.values_list('city', flat=True).distinct()
    donor_blood_groups = Donor.objects.values_list('blood_group', flat=True).distinct()
    
    patients = Patient.objects.all().order_by('-id')[:6]
     
    is_patient = False
    if request.user.is_authenticated:
        is_patient = hasattr(request.user, 'patient') and not hasattr(request.user, 'donor')


    context = {
        'donor_count': Donor.objects.count(),
        'patient_count': Patient.objects.count(),
        'blood_units': BloodStock.objects.aggregate(total=Sum('units'))['total'] or 0,
        'blood_groups': blood_groups, # For available blood units
        'donor_blood_groups': donor_blood_groups, # For search dropdown
        'cities': donor_cities, # For search dropdown
        'patients': patients,
        'is_patient': is_patient,
    }

    return render(request, 'home.html', context)

# ================= DONOR REGISTER ================= #

def donor_register(request):

    if request.method == "POST":

        name = request.POST.get('name')
        email = request.POST.get('email')
        phone = request.POST.get('phone')
        blood = request.POST.get('blood_group')
        age = request.POST.get('age')
        city = request.POST.get('city')
        address = request.POST.get('address')
        password = request.POST.get('password')
        
        if User.objects.filter(username=email).exists():
            messages.error(request, "Email already registered")
            return redirect('donor_register')



        user = User.objects.create_user(
            username=email,
            email=email,
            password=password
        )

        donor = Donor.objects.create(
            user=user,
            name=name,
            phone=phone,
            blood_group=blood,
            age=age,
            city=city,
            address=address
        )

        login(request, user)

        return redirect('donor_dashboard')

    return render(request, 'donor_register.html')

# ================= GENERAL PAGES ================= #


def patient_request(request):
    return render(request, 'patient_request.html')

def contact(request):
    return render(request, 'contact.html')


# ================= DONOR REQUEST BLOOD ================= #
@login_required(login_url='login')
def donor_request_blood(request):
    try:
        donor = Donor.objects.get(user=request.user)
    except Donor.DoesNotExist:
        messages.error(request, "Donor profile not found.")
        return redirect('home')

    if request.method == "POST":
        blood_group = request.POST.get('blood_group')
        units = request.POST.get('units_required')
        hospital = request.POST.get('hospital_name')
        delivery_date = request.POST.get('delivery_date')
        notes = request.POST.get('notes', '')

        # Automatically wrap donor as patient locally to respect the database schema
        # Keeping the patient's default blood group as the donor's own blood group, 
        # but the specific request will use the requested blood_group.
        patient, created = Patient.objects.get_or_create(
            user=request.user,
            defaults={
                'name': donor.name,
                'email': request.user.email or request.user.username,
                'phone': donor.phone,
                'blood_group': donor.blood_group,
                'age': donor.age,
                'city': donor.city,
                'address': donor.address,
                'status': "Approved"
            }
        )

        DonationRequest.objects.create(
            patient=patient,
            blood_group=blood_group,
            city=donor.city,
            priority='High',  # First priority for donors
            units_required=units,
            contact_number=donor.phone,
            delivery_date=delivery_date,
            hospital_name=hospital,
            notes=notes
        )

        messages.success(request, "Your blood request has been placed with HIGH PRIORITY!")
        return redirect('donor_dashboard')

    return render(request, 'donor_request_blood.html', {'donor': donor})

# ================= DONOR PANEL ================= #
def get_compatible_blood_groups(donor_blood):
    # Compatibility Mapping: Donor -> Recipients
    compatibility = {
        'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
        'O+': ['O+', 'A+', 'B+', 'AB+'],
        'A-': ['A-', 'A+', 'AB-', 'AB+'],
        'A+': ['A+', 'AB+'],
        'B-': ['B-', 'B+', 'AB-', 'AB+'],
        'B+': ['B+', 'AB+'],
        'AB-': ['AB-', 'AB+'],
        'AB+': ['AB+']
    }
    return compatibility.get(donor_blood.strip().upper(), [donor_blood])

@never_cache
@login_required(login_url='donor_login')
def donor_dashboard(request):

    donor = Donor.objects.get(user=request.user)
    allowed_groups = get_compatible_blood_groups(donor.blood_group)

    requests = DonationRequest.objects.filter(
        blood_group__in=allowed_groups,
        city__iexact=donor.city.strip(),
        status__iexact="Approved",
        donor__isnull=True
    ).order_by('-created_at')

    context = {
        "donor": donor,
        "total_requests": DonationRequest.objects.count(),
        "accepted_requests": DonationRequest.objects.filter(
            donor=donor,
            status__iexact="Approved"
        ).count(),
        "requests": requests,
    }

    return render(request, "donor_dashboard.html", context)

    
@login_required
def donor_dashboard_data(request):
    try:
        donor = Donor.objects.get(user=request.user)
    except Donor.DoesNotExist:
        return JsonResponse({"error": "No donor"}, status=400)

    allowed_groups = get_compatible_blood_groups(donor.blood_group)

    # ❌ yeh sirf display ke liye hai (count ke liye nahi)
    requests = DonationRequest.objects.filter(
        blood_group__in=allowed_groups,
        city__iexact=donor.city.strip(),
        status__iexact="Approved",
        donor__isnull=True
    )

    # ✅ TOTAL (ALL requests)
    total_requests = DonationRequest.objects.count()

    # ✅ Accepted (sirf is donor ke)
    accepted_requests = DonationRequest.objects.filter(
        donor=donor,
        status__iexact="Approved"
    ).count()

    return JsonResponse({
        "total_requests": total_requests,
        "accepted_requests": accepted_requests,
        "blood_group": donor.blood_group,
        "last_donation": donor.last_donation.strftime("%b %d, %Y") if donor.last_donation else "N/A"
    })
    
@login_required
def donor_requests(request):
    try:
        donor = Donor.objects.get(user=request.user)
    except Donor.DoesNotExist:
        return JsonResponse({"error": "No donor"}, status=400)

    # ✅ clean values (important)
    donor_blood = donor.blood_group.strip().upper()
    donor_city = donor.city.strip().lower()
    allowed_groups = get_compatible_blood_groups(donor_blood)

    requests = DonationRequest.objects.filter(
        blood_group__in=allowed_groups,
        city__iexact=donor_city,
        status="Approved",
        donor__isnull=True
    )

    return render(request, 'donor_requests.html', {'requests': requests})

@login_required
def donor_accept_request(request, request_id):
    donation_request = get_object_or_404(DonationRequest, id=request_id)

    try:
        donor = Donor.objects.get(user=request.user)
    except Donor.DoesNotExist:
        messages.error(request, "Donor not found")
        return redirect('donor_requests')

    if donation_request.status != "Approved" or donation_request.donor is not None:
        messages.warning(request, "Already processed or assigned")
        return redirect('donor_requests')

    donation_request.donor = donor
    donation_request.save()

    # Notify Patient
    Notification.objects.create(
        user=donation_request.patient.user,
        message=f"A Donor ({donor.name}) has accepted your request for {donation_request.blood_group}!"
    )

    messages.success(request, "Request accepted successfully!")

    return redirect('donor_requests')

@login_required
def donor_profile(request):
    donor = Donor.objects.get(user=request.user)

    if request.method == "POST":

        donor.name = request.POST.get("name")
        donor.age = request.POST.get("age")
        donor.phone = request.POST.get("phone")
        donor.city = request.POST.get("city")
        donor.blood_group = request.POST.get("blood_group")

        last_donation = request.POST.get("last_donation")
        donor.last_donation = last_donation if last_donation else None

        donor.save()

        return redirect('donor_dashboard')

    return render(request, 'donor_profile.html', {
        'user_profile': donor
    })
    
@login_required
def donor_change_password(request):
    if request.method == "POST":
        old_password = request.POST.get("old_password")
        new_password1 = request.POST.get("new_password1")
        new_password2 = request.POST.get("new_password2")

        if not request.user.check_password(old_password):
            messages.error(request, "Old password is incorrect")

        elif new_password1 != new_password2:
            messages.error(request, "New passwords do not match")

        else:
            request.user.set_password(new_password1)
            request.user.save()
            update_session_auth_hash(request, request.user)
            messages.success(request, "Password changed successfully")
            return redirect('donor_dashboard')

    return render(request, "donor_change_password.html")


# ================= REDIRECT AFTER LOGIN ================= #

@login_required(login_url='login')
def redirect_dashboard(request):
    if request.user.is_superuser:
        return redirect('dashboard')

    elif Donor.objects.filter(user=request.user).exists():
        return redirect('donor_dashboard')

    elif Patient.objects.filter(user=request.user).exists():
        return redirect('patient_dashboard')

    return redirect('home')
    
# ================= DONOR SUCCESS PAGE ================= #

def donor_success(request):
    return render(request, 'donor_success.html')

# ================= ACCEPT BLOOD REQUEST ================= #

@user_passes_test(admin_only, login_url='login')
def accept_request(request, id):
    req = get_object_or_404(DonationRequest, id=id)

    req.status = "Approved"
    req.save()

    # Notify Patient
    Notification.objects.create(
        user=req.patient.user,
        message=f"Request for {req.blood_group} has been Approved/Published."
    )

    messages.success(request, "Request Approved & Published to Donors")

    return redirect('dashboard')

def search_donors(request):
    
    city = request.GET.get("city", "")
    blood = request.GET.get("blood_group", "")

    donors = Donor.objects.all()

    if city:
        donors = donors.filter(city__iexact=city)
        
    if blood:
        # User (Patient) is searching for their blood type, 
        # so we show Donors who can donate to this blood group.
        # Compatibility Map (Recipient -> Allowed Donors):
        compatibility = {
            'O-': ['O-'],
            'O+': ['O-', 'O+'],
            'A-': ['O-', 'A-'],
            'A+': ['O-', 'O+', 'A-', 'A+'],
            'B-': ['O-', 'B-'],
            'B+': ['O-', 'O+', 'B-', 'B+'],
            'AB-': ['O-', 'A-', 'B-', 'AB-'],
            'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
        }
        
        allowed_donors = compatibility.get(blood.upper(), [blood])
        
        # Filter donors whose actual blood_group is in the allowed_donors list
        donors = donors.filter(blood_group__in=allowed_donors)

    data = list(donors.values("name", "city", "blood_group", "phone"))

    return JsonResponse(data, safe=False)

def add_blood(request):

    if request.method == "POST":

        blood_group = request.POST.get("blood_group")
        units = int(request.POST.get("units"))

        # negative check
        if units < 0:
            messages.error(request, "Units cannot be negative")
            return redirect("dashboard")

        stock, created = BloodStock.objects.get_or_create(
            blood_group=blood_group
        )

        stock.units += units
        stock.save()

    return redirect("dashboard")

def delete_blood(request,id):
    stock = BloodStock.objects.get(id=id)
    stock.delete()
    return redirect("dashboard")

def edit_blood(request):

    if request.method == "POST":

        data = json.loads(request.body)

        # ❌ negative units check
        if int(data["units"]) < 0:
            return JsonResponse({
                "status": "error",
                "message": "Units cannot be negative"
            })

        stock = BloodStock.objects.get(id=data["id"])
        stock.units = data["units"]
        stock.save()

        return JsonResponse({
            "status": "success",
            "units": stock.units
        })
        
def view_donor(request, id):
    donor = get_object_or_404(Donor, id=id)

    context = {
        'donor': donor
    }

    return render(request, 'view_donor.html', context)

def edit_donor(request):
    if request.method == "POST":

        donor_id = request.POST.get("donor_id")
        
        try:
            donor_id = int(donor_id)   
        except:
    
            return redirect('dashboard')

        donor = Donor.objects.get(id=donor_id)
        print("BEFORE:", donor.name)

        donor.name = request.POST.get("name")
        donor.phone = request.POST.get("phone")
        donor.city = request.POST.get("city")
        donor.blood_group = request.POST.get("blood_group")

        donor.save()

        print("AFTER:", donor.name)

    return redirect('dashboard')

def delete_donor(request, id):
    donor = Donor.objects.get(id=id)
    donor.delete()
    return JsonResponse({"status": "success"})

def get_donors(request):
    donors = list(Donor.objects.values('name','phone','city','blood_group').order_by('-created_at'))
    return JsonResponse({'donors': donors})



def submit_contact(request):
    if request.method == "POST":
        name = request.POST.get("name")
        email = request.POST.get("email")
        phone = request.POST.get("phone")
        message = request.POST.get("message")

        # Save to database
        ContactMessage.objects.create(
            name=name,
            email=email,
            phone=phone,
            message=message
        )

        return JsonResponse({"status": "success", "message": "Thank you for contacting us!"})

    return JsonResponse({"status": "error", "message": "Invalid request"})

def delete_message(request, id):
    message = get_object_or_404(ContactMessage, id=id)
    message.delete()
    return redirect('dashboard')

def respond_message(request):
    if request.method == "POST":
        # Example: Send a response
        send_mail(
            subject="Response from Blood Bank",
            message="Thank you for contacting us!",
            from_email="noreply@example.com",
            recipient_list=["user@example.com"],
        )
        return  redirect('dashboard')


def patient_register(request):
    if request.method == "POST":
        name = request.POST.get('name')
        email = request.POST.get('email')
        city = request.POST.get('city')
        age = int(request.POST.get('age'))
        phone = request.POST.get('phone')
        blood_group = request.POST.get('blood_group')
        address = request.POST.get('address')
        password = request.POST.get('password')

        # 🔥 Check duplicate email
        if User.objects.filter(username=email).exists():
            messages.error(request, "Email already registered")
            return redirect('patient_register')

        # ✅ username = email
        user = User.objects.create_user(
            username=email,
            email=email,
            password=password
        )

        # create patient
        Patient.objects.create(
            user=user,
            name=name,
            email=email,
            city=city,
            age=age,
            phone=phone,
            blood_group=blood_group,
            address=address
        )

        messages.success(request, "Registration successful! Please login.")
        return redirect('patient_login')

    return render(request, 'patient_register.html')


def patient_login(request):
    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')

        user = authenticate(request, username=username, password=password)

        if user is not None:
            login(request, user)

            if Patient.objects.filter(user=user).exists():
                return redirect('patient_dashboard')
            else:
                messages.error(request, "Patient profile not found")
                return redirect('patient_login')

        else:
            messages.error(request, "Invalid username or password")

    return render(request, 'patient_login.html')


@login_required
def patient_logout(request):
    logout(request)
    return redirect('home')
  

@login_required(login_url='patient_login')
def create_request(request):
    patient = Patient.objects.get(user=request.user)

    if request.method == "POST":
        blood_group = request.POST.get('blood_group')
        city = request.POST.get('city')
        message = request.POST.get('message')

        DonationRequest.objects.create(
            patient=patient,
            blood_group=blood_group,
            city=city,
            message=message
        )

        return redirect('patient_dashboard')

    return render(request, 'create_request.html')

def select_register(request):
    return render(request, 'select_register.html')

@login_required(login_url='patient_login')
def patient_dashboard(request):
    try:
        patient = Patient.objects.get(user=request.user)
    except Patient.DoesNotExist:
        return redirect('patient_login')

    # Calculate real stats from completed requests
    completed_requests = DonationRequest.objects.filter(patient=patient, status='Completed').count()
    reward_points = completed_requests * 10
    
    last_completed = DonationRequest.objects.filter(patient=patient, status='Completed').order_by('-created_at').first()
    if last_completed:
        next_eligible = last_completed.created_at.date() + timedelta(days=90)
    else:
        next_eligible = date.today()

    context = {
        'patient': patient,
        'total_requests': DonationRequest.objects.filter(patient=patient).count(),
        'pending_requests': DonationRequest.objects.filter(patient=patient, status='Pending').count(),
        'accepted_requests': completed_requests,
        'reward_points': reward_points,
        'next_eligible': next_eligible
    }

    return render(request, 'patient_dashboard.html', context)

@login_required
def patient_dashboard_data(request):
    try:
        patient = Patient.objects.get(user=request.user)
    except Patient.DoesNotExist:
        return JsonResponse({"error": "No patient"}, status=400)

    requests = DonationRequest.objects.filter(patient=patient)

    total_requests = requests.count()
    pending_requests = requests.filter(status='Pending').count()
    completed_requests = requests.filter(status='Completed').count()

    # Logic for next eligibility (3 months after last completed request)
    last_completed = requests.filter(status='Completed').order_by('-created_at').first()
    if last_completed:
        next_eligible_date = last_completed.created_at.date() + timedelta(days=90)
    else:
        next_eligible_date = date.today()

    data = {
        "total_requests": total_requests,
        "pending_requests": pending_requests,
        "accepted_requests": completed_requests, # Using "Completed" for "Accepted" count
        "reward_points": completed_requests * 10,
        "next_eligible": str(next_eligible_date),
        "blood_group": patient.blood_group,

        "requests": list(requests.values("blood_group", "city", "status")),
        "blood": list(BloodStock.objects.values("blood_group", "units"))
    }

    return JsonResponse(data)

@login_required
def patient_requests_data(request):
    try:
        patient = Patient.objects.get(user=request.user)
    except Patient.DoesNotExist:
        return JsonResponse({"requests": []})

    # ✅ FILTER: same blood group + same city
    requests = DonationRequest.objects.filter(
        patient=patient,
        blood_group=patient.blood_group,
        city=patient.city
    )

    data = {
        "requests": [
            {
                "blood_group": r.blood_group,
                "units": r.units,
                "city": r.city,
                "date": r.created_at.strftime("%Y-%m-%d"),
                "status": r.status,
            }
            for r in requests
        ]
    }

    return JsonResponse(data)

@login_required
def patient_profile_data(request):
    patient, created = Patient.objects.get_or_create(user=request.user)

    data = {
        "name": patient.name or "",
        "email": request.user.email or "",
        "blood_group": patient.blood_group or "",
        "city": patient.city or "",
        "phone": patient.phone or "",
    }

    return JsonResponse(data)

@login_required
def update_profile(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)

            patient = Patient.objects.get(user=request.user)

            patient.name = data.get("name")
            patient.blood_group = data.get("blood_group")
            patient.city = data.get("city")
            patient.phone = data.get("phone")
            patient.save()

            request.user.email = data.get("email")
            request.user.save()

            return JsonResponse({"status": "success"})

        except Exception as e:
            print("ERROR:", e)  # 🔥 debug
            return JsonResponse({"status": "error"})


@login_required
def patient_change_password(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)

            current_password = data.get("current_password")
            new_password = data.get("new_password")

            user = request.user

            if not user.check_password(current_password):
                return JsonResponse({
                    "success": False,
                    "message": "Current password is incorrect"
                })

            user.set_password(new_password)
            user.save()

            update_session_auth_hash(request, user)

            return JsonResponse({
                "success": True,
                "message": "Password updated successfully"
            })

        except Exception as e:
            print("ERROR:", e)
            return JsonResponse({
                "success": False,
                "message": "Something went wrong"
            })

    # 🔥 THIS WAS MISSING
    return JsonResponse({
        "success": False,
        "message": "Invalid request method"
    })
    
@login_required(login_url='patient_login')
def send_request(request):
    if request.method == 'POST':
        patient = Patient.objects.get(user=request.user)

        DonationRequest.objects.create(
            patient=patient,
            blood_group=patient.blood_group,
            city=patient.city
        )

        return redirect('patient_dashboard')
    

@login_required(login_url='patient_login')
def submit_request(request):
    if request.method == "POST":
        blood_type = request.POST.get('bloodType')
        units = request.POST.get('units')
        city = request.POST.get('city') 
        phone = request.POST.get('phone')
        delivery_date = request.POST.get('deliveryDate')

        patient = get_object_or_404(Patient, user=request.user)

        DonationRequest.objects.create(
            patient=patient,   
            blood_group=blood_type,
            units_required=1,
            city=city,
            contact_number=phone,
            delivery_date=delivery_date
        )

        return redirect('patient_dashboard')

    return redirect('patient_dashboard')

@user_passes_test(admin_only, login_url='login')
def reject_request(request, id):
    req = get_object_or_404(DonationRequest, id=id)

    req.status = "Rejected"
    req.save()

    # Notify Patient
    Notification.objects.create(
        user=req.patient.user,
        message=f"Admin has Rejected your request for {req.blood_group}."
    )

    messages.error(request, "Request Rejected")

    return redirect('dashboard')

def dashboard_counts(request):
    return JsonResponse({
        "enquiries": ContactMessage.objects.count(),
        "requests": DonationRequest.objects.count()
    })
    

def export_excel(request):

    city = request.GET.get('city')
    blood_group = request.GET.get('blood_group')
    status = request.GET.get('status')

    requests = DonationRequest.objects.all()

    if city:
        requests = requests.filter(city__icontains=city)

    if blood_group:
        requests = requests.filter(blood_group=blood_group)

    if status:
        requests = requests.filter(status=status)

    wb = Workbook()
    ws = wb.active
    ws.title = "Blood Requests"

    # Header
    ws.append(["Name", "City", "Blood Group", "Status"])

    # Data
    for req in requests:
        ws.append([
            req.patient.name,
            req.city,
            req.blood_group,
            req.status
        ])

    response = HttpResponse(
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    response['Content-Disposition'] = 'attachment; filename=blood_requests.xlsx'

    wb.save(response)
    return response



def export_pdf(request):

    city = request.GET.get('city')
    blood_group = request.GET.get('blood_group')
    status = request.GET.get('status')

    requests = DonationRequest.objects.all()

    if city:
        requests = requests.filter(city__icontains=city)

    if blood_group:
        requests = requests.filter(blood_group=blood_group)

    if status:
        requests = requests.filter(status=status)

    response = HttpResponse(content_type='application/pdf')
    response['Content-Disposition'] = 'attachment; filename="blood_requests.pdf"'

    p = canvas.Canvas(response, pagesize=letter)

    y = 750

    p.drawString(50, y, "Blood Request Report")
    y -= 30

    for req in requests:
        line = f"{req.patient.name} | {req.city} | {req.blood_group} | {req.status}"
        p.drawString(50, y, line)
        y -= 20

        if y < 50:
            p.showPage()
            y = 750

    p.save()
    return response


@login_required
def get_notifications(request):
    notifications = Notification.objects.filter(user=request.user, is_read=False).order_by('-created_at')

    data = [{
        'id': n.id,
        'message': n.message,
        'time': n.created_at.strftime("%H:%M")
    } for n in notifications]

    return JsonResponse({'notifications': data})

@csrf_exempt
@login_required
def mark_notification_read(request):
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            notif_id = data.get("id")
            Notification.objects.filter(id=notif_id, user=request.user).update(is_read=True)
            return JsonResponse({"status": "success"})
        except:
            return JsonResponse({"status": "error"}, status=400)

@csrf_exempt
@login_required
def mark_all_notifications_read(request):
    if request.method == "POST":
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return JsonResponse({"status": "success"})



