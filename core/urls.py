from django.urls import path
from django.contrib.auth import views as auth_views
from django.shortcuts import redirect
from . import views
from django.contrib.auth.views import LogoutView




urlpatterns = [
    path('', views.home, name='home'),

    # General login/logout (for admins or default)
    path('login/', auth_views.LoginView.as_view(template_name='login.html'), name='login'),
    path('logout/', LogoutView.as_view(next_page='home'), name='logout'),

    # Admin dashboard
    path('dashboard/', views.dashboard, name='dashboard'),
    path('dashboard-counts/', views.dashboard_counts, name='dashboard_counts'),
   


    # Donor URLs
    path('donor/register/', views.donor_register, name='donor_register'),
    path('donor/success/', views.donor_success, name='donor_success'),
    path('donor/dashboard/', views.donor_dashboard, name='donor_dashboard'),
    path('donor/request-blood/', views.donor_request_blood, name='donor_request_blood'),
    path('donor/requests/', views.donor_requests, name='donor_requests'),
    path('donor/profile/', views.donor_profile, name='donor_profile'),
    path('donor/change-password/', views.donor_change_password, name='donor_change_password'),
    path('donor/view/<int:id>/', views.view_donor, name='view_donor'),
    path('edit-donor/', views.edit_donor, name='edit_donor'),
    path('delete-donor/<int:id>/', views.delete_donor, name='delete_donor'),
    path('donor-data/', views.donor_dashboard_data, name='donor_data'),
    path('search-donors/', views.search_donors, name='search_donors'),
    
    

    # Blood stock management
    path('add-blood/', views.add_blood, name='add_blood'),
    path('edit-blood/', views.edit_blood, name='edit_blood'),
    path('delete-blood/<int:id>/', views.delete_blood, name='delete_blood'),

    # Contact messages
    path('contact/', views.contact, name='contact'),
    path('submit-contact/', views.submit_contact, name='submit_contact'),
    path('delete-message/<int:id>/', views.delete_message, name='delete_message'),
    path('respond-message/', views.respond_message, name='respond_message'),

    # Patient URLs
    path('patient-register/', views.patient_register, name='patient_register'),
    path('patient-login/', views.patient_login, name='patient_login'),
    path('patient-dashboard/', views.patient_dashboard, name='patient_dashboard'),
    path('patient-logout/', views.patient_logout, name='patient_logout'),
    path('create-request/', views.create_request, name='create_request'),
    path('submit-request/', views.submit_request, name='submit_request'),
    path('reject-request/<int:id>/', views.reject_request, name='reject_request'),
    path('export/excel/', views.export_excel, name='export_excel'),
    path('export/pdf/', views.export_pdf, name='export_pdf'),
    path('get-notifications/', views.get_notifications),
    path('mark-notification-read/', views.mark_notification_read),
    path('mark-all-notifications-read/', views.mark_all_notifications_read),
    path('patient-data/', views.patient_dashboard_data, name='patient_dashboard_data'),
    path('patient/requests-data/', views.patient_requests_data, name='patient_requests_data'),
    path('patient/update-profile/', views.update_profile, name='update_profile'),
    path('patient/profile-data/', views.patient_profile_data, name='patient_profile_data'),
    path('patient/change-password/', views.patient_change_password, name='patient_change_password'),
    path('patient/logout/', views.patient_logout, name='patient_logout'),
    
    

    # Redirect after login based on user type
    path('redirect/', views.redirect_dashboard, name='redirect_dashboard'),

    # Select register page
    path('register/', views.select_register, name='select_register'),

    # Donor AJAX API
    path('get-donors/', views.get_donors, name='get_donors'),
    
    # Accept blood request
    path('accept-request/<int:id>/', views.accept_request, name='accept_request'),
    
    # Donor request page
    path('donor/requests/', views.donor_requests, name='donor_requests'),

    # Donor accept request (if needed)
    path('donor/accept-request/<int:request_id>/', views.donor_accept_request, name='donor_accept_request'),

    
    
    
]




