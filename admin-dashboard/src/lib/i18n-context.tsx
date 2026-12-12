'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'EN' | 'PL';

interface Translations {
  [key: string]: {
    EN: string;
    PL: string;
  };
}

const translations: Translations = {
  // TopBar & Layout
  'Vistula University in Warsaw': {
    EN: 'Vistula University in Warsaw',
    PL: 'Akademia Finansów i Biznesu Vistula',
  },
  'User': { EN: 'User', PL: 'Użytkownik' },
  'Log out': { EN: 'Log out', PL: 'Wyloguj się' },
  'Vistula RFID Attendance System': {
    EN: 'Vistula RFID Attendance System',
    PL: 'System Obecności RFID Vistula',
  },

  // Navigation
  'DASHBOARD': { EN: 'DASHBOARD', PL: 'PANEL GŁÓWNY' },
  'ANALYTICS': { EN: 'ANALYTICS', PL: 'ANALITYKA' },
  'EMPLOYEES': { EN: 'EMPLOYEES', PL: 'PRACOWNICY' },
  'USERS': { EN: 'USERS', PL: 'UŻYTKOWNICY' },
  'REPORTS': { EN: 'REPORTS', PL: 'RAPORTY' },
  'ATTENDANCE': { EN: 'ATTENDANCE', PL: 'OBECNOŚĆ' },
  'LEAVES': { EN: 'LEAVES', PL: 'URLOPY' },
  'MANUAL ENTRY': { EN: 'MANUAL ENTRY', PL: 'WPIS RĘCZNY' },
  'DEVICES': { EN: 'DEVICES', PL: 'URZĄDZENIA' },
  'SHIFTS': { EN: 'SHIFTS', PL: 'ZMIANY' },
  'AUDIT LOGS': { EN: 'AUDIT LOGS', PL: 'DZIENNIK ZDARZEŃ' },
  'SETTINGS': { EN: 'SETTINGS', PL: 'USTAWIENIA' },

  // Login Page
  'RFID Attendance System': { EN: 'RFID Attendance System', PL: 'System Obecności RFID' },
  'Username or Email': { EN: 'Username or Email', PL: 'Nazwa użytkownika lub e-mail' },
  'Password': { EN: 'Password', PL: 'Hasło' },
  'Sign in': { EN: 'Sign in', PL: 'Zaloguj się' },
  'Signing in...': { EN: 'Signing in...', PL: 'Logowanie...' },
  'Forgot password?': { EN: 'Forgot password?', PL: 'Nie pamiętasz hasła?' },
  'Reset Password': { EN: 'Reset Password', PL: 'Resetuj hasło' },
  'Enter your email or username and we will send a temporary password to your email address.': {
    EN: 'Enter your email or username and we will send a temporary password to your email address.',
    PL: 'Wprowadź swój e-mail lub nazwę użytkownika, a wyślemy tymczasowe hasło na Twój adres e-mail.',
  },
  'Send Reset Email': { EN: 'Send Reset Email', PL: 'Wyślij e-mail resetujący' },
  'Sending...': { EN: 'Sending...', PL: 'Wysyłanie...' },
  'Cancel': { EN: 'Cancel', PL: 'Anuluj' },
  'Please enter both username and password.': {
    EN: 'Please enter both username and password.',
    PL: 'Proszę podać nazwę użytkownika i hasło.',
  },
  'Invalid username or password': {
    EN: 'Invalid username or password',
    PL: 'Nieprawidłowa nazwa użytkownika lub hasło',
  },

  // Dashboard Page
  'Dashboard': { EN: 'Dashboard', PL: 'Panel Główny' },
  'Daily Overview': { EN: 'Daily Overview', PL: 'Podsumowanie dnia' },
  'Active employees': { EN: 'Active employees', PL: 'Aktywni pracownicy' },
  'Total employees': { EN: 'Total employees', PL: 'Pracownicy ogółem' },
  'Present today': { EN: 'Present today', PL: 'Obecni dzisiaj' },
  'Absent today': { EN: 'Absent today', PL: 'Nieobecni dzisiaj' },
  'Manual entries today': { EN: 'Manual entries today', PL: 'Wpisy ręczne dzisiaj' },
  'Late arrivals': { EN: 'Late arrivals', PL: 'Spóźnienia' },
  'Absence rate': { EN: 'Absence rate', PL: 'Wskaźnik nieobecności' },
  'Total overtime': { EN: 'Total overtime', PL: 'Suma nadgodzin' },
  'Device health': { EN: 'Device health', PL: 'Stan urządzeń' },
  'Attendance trends (Last 3 days)': {
    EN: 'Attendance trends (Last 3 days)',
    PL: 'Trendy obecności (ostatnie 3 dni)',
  },
  'Shortcuts': { EN: 'Shortcuts', PL: 'Skróty' },
  'Employee roster': { EN: 'Employee roster', PL: 'Lista pracowników' },
  'HR & User accounts': { EN: 'HR & User accounts', PL: 'Konta HR i użytkowników' },
  'New manual entry': { EN: 'New manual entry', PL: 'Nowy wpis ręczny' },
  'RFID assignments': { EN: 'RFID assignments', PL: 'Przypisania RFID' },
  'Attendance history': { EN: 'Attendance history', PL: 'Historia obecności' },
  'Recent activity': { EN: 'Recent activity', PL: 'Ostatnia aktywność' },
  'EMPLOYEE': { EN: 'EMPLOYEE', PL: 'PRACOWNIK' },
  'TIME': { EN: 'TIME', PL: 'CZAS' },
  'TYPE': { EN: 'TYPE', PL: 'TYP' },
  'SOURCE': { EN: 'SOURCE', PL: 'ŹRÓDŁO' },
  "Today's status": { EN: "Today's status", PL: 'Dzisiejszy status' },
  'STATUS': { EN: 'STATUS', PL: 'STATUS' },
  'LAST SEEN': { EN: 'LAST SEEN', PL: 'OSTATNIO WIDZIANY' },
  'ARRIVED / SEEN': { EN: 'ARRIVED / SEEN', PL: 'PRZYBYCIE / WIDZIANO' },
  'No recent scan activity recorded yet.': {
    EN: 'No recent scan activity recorded yet.',
    PL: 'Brak zarejestrowanych skanów.',
  },
  'No active employees found.': {
    EN: 'No active employees found.',
    PL: 'Nie znaleziono aktywnych pracowników.',
  },

  // Statuses & Badges
  'Present': { EN: 'Present', PL: 'Obecny' },
  'Absent': { EN: 'Absent', PL: 'Nieobecny' },
  'Late': { EN: 'Late', PL: 'Spóźniony' },
  'On Leave': { EN: 'On Leave', PL: 'Na urlopie' },
  'IN': { EN: 'IN', PL: 'WEJŚCIE' },
  'OUT': { EN: 'OUT', PL: 'WYJŚCIE' },
  'Manual': { EN: 'Manual', PL: 'Ręczny' },
  'RFID': { EN: 'RFID', PL: 'RFID' },
  'Active': { EN: 'Active', PL: 'Aktywny' },
  'Disabled': { EN: 'Disabled', PL: 'Wyłączony' },
  'Pending': { EN: 'Pending', PL: 'Oczekujące' },
  'Approved': { EN: 'Approved', PL: 'Zatwierdzone' },
  'Rejected': { EN: 'Rejected', PL: 'Odrzucone' },
  'Reviewed': { EN: 'Reviewed', PL: 'Rozpatrzone' },

  // Analytics Page
  'Analytics': { EN: 'Analytics', PL: 'Analityka' },
  'Deep dive into attendance trends and department statistics.': {
    EN: 'Deep dive into attendance trends and department statistics.',
    PL: 'Szczegółowa analiza trendów obecności i statystyk działów.',
  },
  '7-Day Attendance Trend': {
    EN: '7-Day Attendance Trend',
    PL: 'Trend obecności z 7 dni',
  },
  'Employees Present': { EN: 'Employees Present', PL: 'Obecni pracownicy' },
  'Department Attendance (Today)': {
    EN: 'Department Attendance (Today)',
    PL: 'Obecność w działach (dzisiaj)',
  },
  'Punctuality Overview (Today)': {
    EN: 'Punctuality Overview (Today)',
    PL: 'Przegląd punktualności (dzisiaj)',
  },
  'Live Campus Traffic Heatmap': {
    EN: 'Live Campus Traffic Heatmap',
    PL: 'Mapa natężenia ruchu na kampusie',
  },
  'Department Leaderboard (Punctuality)': {
    EN: 'Department Leaderboard (Punctuality)',
    PL: 'Ranking punktualności działów',
  },
  'No data available for leaderboard.': {
    EN: 'No data available for leaderboard.',
    PL: 'Brak danych do rankingu.',
  },
  'Empty (0)': { EN: 'Empty (0)', PL: 'Brak (0)' },
  'Low (1-9)': { EN: 'Low (1-9)', PL: 'Niskie (1-9)' },
  'Medium (10-29)': { EN: 'Medium (10-29)', PL: 'Średnie (10-29)' },
  'High (30-49)': { EN: 'High (30-49)', PL: 'Wysokie (30-49)' },
  'Very High (50+)': { EN: 'Very High (50+)', PL: 'Bardzo wysokie (50+)' },
  'active scans today': { EN: 'active scans today', PL: 'aktywnych skanów dzisiaj' },
  'scans': { EN: 'scans', PL: 'skanów' },

  // Employees & Profile Pages
  'Employees': { EN: 'Employees', PL: 'Pracownicy' },
  'Manage employee records and assign RFID tags.': {
    EN: 'Manage employee records and assign RFID tags.',
    PL: 'Zarządzaj rekordami pracowników i przypisuj tagi RFID.',
  },
  'Manage employee records, synchronize with USOS, and assign RFID tags.': {
    EN: 'Manage employee records, synchronize with USOS, and assign RFID tags.',
    PL: 'Zarządzaj rekordami pracowników, synchronizuj z USOS i przypisuj karty RFID.',
  },
  'Employee Roster': { EN: 'Employee Roster', PL: 'Lista pracowników' },
  'ID': { EN: 'ID', PL: 'ID' },
  'First Name': { EN: 'First Name', PL: 'Imię' },
  'Last Name': { EN: 'Last Name', PL: 'Nazwisko' },
  'Department': { EN: 'Department', PL: 'Dział' },
  'Department / Faculty': { EN: 'Department / Faculty', PL: 'Dział / Wydział' },
  'Status': { EN: 'Status', PL: 'Status' },
  'Not Assigned': { EN: 'Not Assigned', PL: 'Nie przypisano' },
  'Search by name or ID...': {
    EN: 'Search by name or ID...',
    PL: 'Szukaj po nazwisku lub ID...',
  },
  'Actions': { EN: 'Actions', PL: 'Akcje' },
  'ACTIONS': { EN: 'ACTIONS', PL: 'AKCJE' },
  'View Profile': { EN: 'View Profile', PL: 'Zobacz profil' },
  'Back to Employees': { EN: 'Back to Employees', PL: 'Powrót do pracowników' },
  'Employee Profile': { EN: 'Employee Profile', PL: 'Profil pracownika' },
  'Employee not found': { EN: 'Employee not found', PL: 'Nie znaleziono pracownika' },
  'Sync from USOS': { EN: 'Sync from USOS', PL: 'Synchronizuj z USOS' },
  'Syncing USOS...': { EN: 'Syncing USOS...', PL: 'Synchronizacja z USOS...' },
  'USOS Synchronization Complete': {
    EN: 'USOS Synchronization Complete',
    PL: 'Synchronizacja z USOS zakończona',
  },
  'USOS Sync Failed': { EN: 'USOS Sync Failed', PL: 'Błąd synchronizacji USOS' },
  'Could not synchronize employees from USOS.': {
    EN: 'Could not synchronize employees from USOS.',
    PL: 'Nie udało się zsynchronizować pracowników z USOS.',
  },
  'Add Employee': { EN: 'Add Employee', PL: 'Dodaj pracownika' },
  'Add New Employee': { EN: 'Add New Employee', PL: 'Dodaj nowego pracownika' },
  'Create Employee': { EN: 'Create Employee', PL: 'Utwórz pracownika' },
  'Employee Created': { EN: 'Employee Created', PL: 'Utworzono pracownika' },
  'New employee has been added to the roster.': {
    EN: 'New employee has been added to the roster.',
    PL: 'Nowy pracownik został dodany do listy.',
  },
  'Failed to create employee.': {
    EN: 'Failed to create employee.',
    PL: 'Nie udało się utworzyć pracownika.',
  },
  'Employee Number / USOS ID': {
    EN: 'Employee Number / USOS ID',
    PL: 'Numer pracownika / ID USOS',
  },
  'Initial RFID Card UID (Optional)': {
    EN: 'Initial RFID Card UID (Optional)',
    PL: 'Początkowy UID karty RFID (opcjonalnie)',
  },
  'Creating...': { EN: 'Creating...', PL: 'Tworzenie...' },
  'Assign': { EN: 'Assign', PL: 'Przypisz' },
  'Replace': { EN: 'Replace', PL: 'Zmień' },
  'Assign RFID Card': { EN: 'Assign RFID Card', PL: 'Przypisz kartę RFID' },
  'Replace RFID Card': { EN: 'Replace RFID Card', PL: 'Zmień kartę RFID' },
  'RFID Card UID': { EN: 'RFID Card UID', PL: 'UID karty RFID' },
  'Scan or type the physical RFID UID for': {
    EN: 'Scan or type the physical RFID UID for',
    PL: 'Zeskanuj lub wpisz fizyczny UID karty RFID dla',
  },
  'Save RFID': { EN: 'Save RFID', PL: 'Zapisz RFID' },
  'Saving...': { EN: 'Saving...', PL: 'Zapisywanie...' },
  'RFID Updated': { EN: 'RFID Updated', PL: 'Zaktualizowano RFID' },
  'RFID card UID has been assigned to this employee.': {
    EN: 'RFID card UID has been assigned to this employee.',
    PL: 'UID karty RFID został przypisany do pracownika.',
  },
  'Failed to assign RFID card.': {
    EN: 'Failed to assign RFID card.',
    PL: 'Nie udało się przypisać karty RFID.',
  },
  'Shift': { EN: 'Shift', PL: 'Zmiana' },
  'No Shift': { EN: 'No Shift', PL: 'Brak zmiany' },
  'Shift Updated': { EN: 'Shift Updated', PL: 'Zaktualizowano zmianę' },
  'Employee shift has been updated.': {
    EN: 'Employee shift has been updated.',
    PL: 'Zmiana pracownika została zaktualizowana.',
  },
  'Disable Account': { EN: 'Disable Account', PL: 'Wyłącz konto' },
  'Enable Account': { EN: 'Enable Account', PL: 'Włącz konto' },
  'Generate Portal Login': {
    EN: 'Generate Portal Login',
    PL: 'Wygeneruj dostęp do portalu',
  },
  'Remove Portal Access': {
    EN: 'Remove Portal Access',
    PL: 'Usuń dostęp do portalu',
  },
  'Portal Login Generated': {
    EN: 'Portal Login Generated',
    PL: 'Wygenerowano dane logowania',
  },
  'WARNING: Please copy these credentials now. For security reasons, the password will never be shown again!': {
    EN: 'WARNING: Please copy these credentials now. For security reasons, the password will never be shown again!',
    PL: 'UWAGA: Skopiuj te dane teraz. Ze względów bezpieczeństwa hasło nie zostanie pokazane ponownie!',
  },
  'I have saved these credentials (Close)': {
    EN: 'I have saved these credentials (Close)',
    PL: 'Zapisałem dane logowania (Zamknij)',
  },
  'Account Removed': { EN: 'Account Removed', PL: 'Usunięto konto' },
  'Portal access has been permanently removed for this employee.': {
    EN: 'Portal access has been permanently removed for this employee.',
    PL: 'Dostęp do portalu dla tego pracownika został trwale usunięty.',
  },
  'Failed to create account.': {
    EN: 'Failed to create account.',
    PL: 'Nie udało się utworzyć konta.',
  },
  'Failed to remove account.': {
    EN: 'Failed to remove account.',
    PL: 'Nie udało się usunąć konta.',
  },
  'Attendance History': { EN: 'Attendance History', PL: 'Historia obecności' },

  // Users Management Page
  'User & HR Accounts': {
    EN: 'User & HR Accounts',
    PL: 'Konta użytkowników i HR',
  },
  'Add multiple HR or Admin accounts, disable old accounts, remove users, and reset passwords via email.': {
    EN: 'Add multiple HR or Admin accounts, disable old accounts, remove users, and reset passwords via email.',
    PL: 'Dodawaj wiele kont HR lub Administratora, wyłączaj stare konta, usuwaj użytkowników i resetuj hasła przez e-mail.',
  },
  'All Roles': { EN: 'All Roles', PL: 'Wszystkie role' },
  'Add HR / User Account': {
    EN: 'Add HR / User Account',
    PL: 'Dodaj konto HR / użytkownika',
  },
  'System Accounts Directory': {
    EN: 'System Accounts Directory',
    PL: 'Katalog kont systemowych',
  },
  'No user accounts found.': {
    EN: 'No user accounts found.',
    PL: 'Nie znaleziono kont użytkowników.',
  },
  'USERNAME': { EN: 'USERNAME', PL: 'UŻYTKOWNIK' },
  'EMAIL': { EN: 'EMAIL', PL: 'E-MAIL' },
  'ROLE': { EN: 'ROLE', PL: 'ROLA' },
  'LAST LOGIN': { EN: 'LAST LOGIN', PL: 'OSTATNIE LOGOWANIE' },
  'You': { EN: 'You', PL: 'Ty' },
  'Reset Password & Email': {
    EN: 'Reset Password & Email',
    PL: 'Resetuj hasło i wyślij e-mail',
  },
  'Disable': { EN: 'Disable', PL: 'Wyłącz' },
  'Enable': { EN: 'Enable', PL: 'Włącz' },
  'Remove Account': { EN: 'Remove Account', PL: 'Usuń konto' },
  'Add New HR / System Account': {
    EN: 'Add New HR / System Account',
    PL: 'Dodaj nowe konto HR / systemowe',
  },
  'Create an additional HR, Administrator, or Supervisor login and optionally send credentials to their email.': {
    EN: 'Create an additional HR, Administrator, or Supervisor login and optionally send credentials to their email.',
    PL: 'Utwórz dodatkowe konto HR, Administratora lub Przełożonego i opcjonalnie wyślij dane logowania na e-mail.',
  },
  'Role': { EN: 'Role', PL: 'Rola' },
  'Username': { EN: 'Username', PL: 'Nazwa użytkownika' },
  'University Email': { EN: 'University Email', PL: 'Uczelniany e-mail' },
  'Initial Password (leave blank to auto-generate)': {
    EN: 'Initial Password (leave blank to auto-generate)',
    PL: 'Hasło początkowe (zostaw puste, aby wygenerować)',
  },
  'Send login credentials to user email': {
    EN: 'Send login credentials to user email',
    PL: 'Wyślij dane logowania na adres e-mail użytkownika',
  },
  'Create Account': { EN: 'Create Account', PL: 'Utwórz konto' },
  'Account Created Successfully': {
    EN: 'Account Created Successfully',
    PL: 'Konto zostało utworzone',
  },
  'Account Disabled': { EN: 'Account Disabled', PL: 'Konto wyłączone' },
  'Account Enabled': { EN: 'Account Enabled', PL: 'Konto włączone' },
  'Password Reset & Dispatched': {
    EN: 'Password Reset & Dispatched',
    PL: 'Hasło zresetowane i wysłane',
  },
  'Reset Password & Send Email': {
    EN: 'Reset Password & Send Email',
    PL: 'Resetuj hasło i wyślij e-mail',
  },
  'Reset password for': { EN: 'Reset password for', PL: 'Resetuj hasło dla' },
  'New Password (leave blank to auto-generate)': {
    EN: 'New Password (leave blank to auto-generate)',
    PL: 'Nowe hasło (zostaw puste, aby wygenerować)',
  },
  'Send password reset email to': {
    EN: 'Send password reset email to',
    PL: 'Wyślij e-mail z resetem hasła na adres',
  },
  'Dispatched Email Notification': {
    EN: 'Dispatched Email Notification',
    PL: 'Wysłane powiadomienie e-mail',
  },
  'Done': { EN: 'Done', PL: 'Gotowe' },
  'Failed to create user account.': {
    EN: 'Failed to create user account.',
    PL: 'Nie udało się utworzyć konta użytkownika.',
  },
  'Failed to update account status.': {
    EN: 'Failed to update account status.',
    PL: 'Nie udało się zaktualizować statusu konta.',
  },
  'Failed to reset password.': {
    EN: 'Failed to reset password.',
    PL: 'Nie udało się zresetować hasła.',
  },
  'The user account has been permanently deleted.': {
    EN: 'The user account has been permanently deleted.',
    PL: 'Konto użytkownika zostało trwale usunięte.',
  },
  'Failed to delete user account.': {
    EN: 'Failed to delete user account.',
    PL: 'Nie udało się usunąć konta użytkownika.',
  },

  // Attendance Page
  'Attendance': { EN: 'Attendance', PL: 'Obecność' },
  'View and filter daily attendance logs.': {
    EN: 'View and filter daily attendance logs.',
    PL: 'Przeglądaj i filtruj codzienne dzienniki obecności.',
  },
  'Attendance Logs': { EN: 'Attendance Logs', PL: 'Dzienniki obecności' },
  'Emp ID': { EN: 'Emp ID', PL: 'ID Prac.' },
  'Name': { EN: 'Name', PL: 'Imię i nazwisko' },
  'Date': { EN: 'Date', PL: 'Data' },
  'Check In': { EN: 'Check In', PL: 'Czas wejścia' },
  'Check Out': { EN: 'Check Out', PL: 'Czas wyjścia' },
  'Worked': { EN: 'Worked', PL: 'Przepracowano' },
  'Source': { EN: 'Source', PL: 'Źródło' },
  'OT': { EN: 'OT', PL: 'Nadgodziny' },
  'UT': { EN: 'UT', PL: 'Niedogodziny' },
  'Export Excel': { EN: 'Export Excel', PL: 'Eksportuj do Excel' },
  'Export PDF': { EN: 'Export PDF', PL: 'Eksportuj do PDF' },

  // Reports Page
  'Custom Reports': { EN: 'Custom Reports', PL: 'Raporty niestandardowe' },
  'Filter, group, and export your attendance data.': {
    EN: 'Filter, group, and export your attendance data.',
    PL: 'Filtruj, grupuj i eksportuj dane obecności.',
  },
  'Report Parameters': { EN: 'Report Parameters', PL: 'Parametry raportu' },
  'Start Date': { EN: 'Start Date', PL: 'Data początkowa' },
  'End Date': { EN: 'End Date', PL: 'Data końcowa' },
  'Department (Optional)': { EN: 'Department (Optional)', PL: 'Dział (opcjonalnie)' },
  'e.g. IT': { EN: 'e.g. IT', PL: 'np. IT' },
  'Columns to Include': { EN: 'Columns to Include', PL: 'Kolumny do uwzględnienia' },
  'Generate Preview': { EN: 'Generate Preview', PL: 'Generuj podgląd' },
  'Generating...': { EN: 'Generating...', PL: 'Generowanie...' },
  'Data Preview & Export': {
    EN: 'Data Preview & Export',
    PL: 'Podgląd danych i eksport',
  },
  'Select parameters and click Generate Preview to load data.': {
    EN: 'Select parameters and click Generate Preview to load data.',
    PL: 'Wybierz parametry i kliknij Generuj podgląd, aby wczytać dane.',
  },
  'No records found for the selected criteria.': {
    EN: 'No records found for the selected criteria.',
    PL: 'Nie znaleziono rekordów dla wybranych kryteriów.',
  },

  // Leaves Page & Employee Portal
  'Leave Requests': { EN: 'Leave Requests', PL: 'Wnioski urlopowe' },
  'Review, approve, or reject employee time-off and business trip requests.': {
    EN: 'Review, approve, or reject employee time-off and business trip requests.',
    PL: 'Przeglądaj, zatwierdzaj lub odrzucaj wnioski o urlop i delegacje.',
  },
  'Submitted Leave Requests': {
    EN: 'Submitted Leave Requests',
    PL: 'Złożone wnioski urlopowe',
  },
  'No leave requests found.': {
    EN: 'No leave requests found.',
    PL: 'Nie znaleziono wniosków urlopowych.',
  },
  'DEPARTMENT': { EN: 'DEPARTMENT', PL: 'DZIAŁ' },
  'DATES': { EN: 'DATES', PL: 'DATY' },
  'REASON': { EN: 'REASON', PL: 'POWÓD' },
  'Approve': { EN: 'Approve', PL: 'Zatwierdź' },
  'Reject': { EN: 'Reject', PL: 'Odrzuć' },
  'Leave Approved': { EN: 'Leave Approved', PL: 'Urlop zatwierdzony' },
  'Leave Rejected': { EN: 'Leave Rejected', PL: 'Urlop odrzucony' },
  'Employee leave request status has been updated.': {
    EN: 'Employee leave request status has been updated.',
    PL: 'Status wniosku urlopowego został zaktualizowany.',
  },
  'Failed to update leave status.': {
    EN: 'Failed to update leave status.',
    PL: 'Nie udało się zaktualizować statusu wniosku.',
  },
  'My Portal': { EN: 'My Portal', PL: 'Mój Portal' },
  'Welcome back!': { EN: 'Welcome back!', PL: 'Witamy ponownie!' },
  'Request Time Off': { EN: 'Request Time Off', PL: 'Złóż wniosek o nieobecność' },
  'Type': { EN: 'Type', PL: 'Typ' },
  'Vacation': { EN: 'Vacation', PL: 'Urlop wypoczynkowy' },
  'Sick Leave': { EN: 'Sick Leave', PL: 'Zwolnienie lekarskie' },
  'Business Trip': { EN: 'Business Trip', PL: 'Podróż służbowa' },
  'Other': { EN: 'Other', PL: 'Inne' },
  'Reason': { EN: 'Reason', PL: 'Powód' },
  'Optional notes...': { EN: 'Optional notes...', PL: 'Dodatkowe uwagi...' },
  'Submit Request': { EN: 'Submit Request', PL: 'Wyślij wniosek' },
  'Leave Request Submitted': {
    EN: 'Leave Request Submitted',
    PL: 'Wniosek urlopowy złożony',
  },
  'Your request is pending HR approval.': {
    EN: 'Your request is pending HR approval.',
    PL: 'Twój wniosek oczekuje na akceptację działu HR.',
  },
  'Failed to submit leave request.': {
    EN: 'Failed to submit leave request.',
    PL: 'Nie udało się złożyć wniosku urlopowego.',
  },
  'Recent Attendance': { EN: 'Recent Attendance', PL: 'Ostatnia obecność' },
  'DATE': { EN: 'DATE', PL: 'DATA' },
  'No recent scans.': { EN: 'No recent scans.', PL: 'Brak ostatnich skanów.' },
  'My Leave Requests': { EN: 'My Leave Requests', PL: 'Moje wnioski urlopowe' },

  // Manual Attendance Page
  'Manual Attendance': { EN: 'Manual Attendance', PL: 'Obecność Ręczna' },
  'Submit manual check-in or check-out for employees.': {
    EN: 'Submit manual check-in or check-out for employees.',
    PL: 'Wprowadź ręczne wejście lub wyjście dla pracowników.',
  },
  'Log Attendance': { EN: 'Log Attendance', PL: 'Zarejestruj obecność' },
  'All manual entries are strictly audited and permanently logged.': {
    EN: 'All manual entries are strictly audited and permanently logged.',
    PL: 'Wszystkie ręczne wpisy są ściśle kontrolowane i trwale zapisywane.',
  },
  'Employee': { EN: 'Employee', PL: 'Pracownik' },
  'Select an employee': { EN: 'Select an employee', PL: 'Wybierz pracownika' },
  'Scan Type': { EN: 'Scan Type', PL: 'Typ skanowania' },
  'Date & Time': { EN: 'Date & Time', PL: 'Data i czas' },
  'Reason for Manual Entry': {
    EN: 'Reason for Manual Entry',
    PL: 'Powód ręcznego wpisu',
  },
  'e.g. Forgot RFID Card, System Outage': {
    EN: 'e.g. Forgot RFID Card, System Outage',
    PL: 'np. Zapomniał karty RFID, Awaria systemu',
  },
  'Submit Record': { EN: 'Submit Record', PL: 'Zatwierdź wpis' },
  'Submitting...': { EN: 'Submitting...', PL: 'Zatwierdzanie...' },
  'Manual attendance record submitted successfully.': {
    EN: 'Manual attendance record submitted successfully.',
    PL: 'Ręczny wpis obecności został pomyślnie dodany.',
  },
  'Please fill out all fields.': {
    EN: 'Please fill out all fields.',
    PL: 'Proszę wypełnić wszystkie pola.',
  },

  // Devices Page
  'Devices': { EN: 'Devices', PL: 'Urządzenia' },
  'Monitor the health and connection status of RFID edge devices.': {
    EN: 'Monitor the health and connection status of RFID edge devices.',
    PL: 'Monitoruj stan i połączenie urządzeń RFID.',
  },
  'Register Device': { EN: 'Register Device', PL: 'Zarejestruj urządzenie' },
  'Register New RFID Edge Device': {
    EN: 'Register New RFID Edge Device',
    PL: 'Zarejestruj nowe urządzenie RFID',
  },
  'Register & Issue API Key': {
    EN: 'Register & Issue API Key',
    PL: 'Zarejestruj i wygeneruj klucz API',
  },
  'Registering...': { EN: 'Registering...', PL: 'Rejestrowanie...' },
  'Device Registered': {
    EN: 'Device Registered',
    PL: 'Urządzenie zarejestrowane',
  },
  'Copy the API key now to provision the hardware scanner.': {
    EN: 'Copy the API key now to provision the hardware scanner.',
    PL: 'Skopiuj klucz API, aby skonfigurować czytnik sprzętowy.',
  },
  'Failed to register device.': {
    EN: 'Failed to register device.',
    PL: 'Nie udało się zarejestrować urządzenia.',
  },
  'Device API Key Generated': {
    EN: 'Device API Key Generated',
    PL: 'Wygenerowano klucz API urządzenia',
  },
  'IMPORTANT: Copy this X-API-KEY now for your ESP32 firmware or RFID Simulator. It will not be shown again.': {
    EN: 'IMPORTANT: Copy this X-API-KEY now for your ESP32 firmware or RFID Simulator. It will not be shown again.',
    PL: 'WAŻNE: Skopiuj teraz ten klucz X-API-KEY do oprogramowania ESP32 lub symulatora RFID. Nie zostanie pokazany ponownie.',
  },
  'Device': { EN: 'Device', PL: 'Urządzenie' },
  'X-API-KEY': { EN: 'X-API-KEY', PL: 'X-API-KEY' },
  'OTA Firmware Update': {
    EN: 'OTA Firmware Update',
    PL: 'Aktualizacja oprogramowania OTA',
  },
  'Current Active Version': {
    EN: 'Current Active Version',
    PL: 'Aktualna wersja',
  },
  'Version Number': { EN: 'Version Number', PL: 'Numer wersji' },
  'Firmware Binary (.bin)': {
    EN: 'Firmware Binary (.bin)',
    PL: 'Plik oprogramowania (.bin)',
  },
  'Upload & Deploy': { EN: 'Upload & Deploy', PL: 'Prześlij i wdróż' },
  'Uploading...': { EN: 'Uploading...', PL: 'Przesyłanie...' },
  'Devices will automatically download this update during their next check-in.': {
    EN: 'Devices will automatically download this update during their next check-in.',
    PL: 'Urządzenia automatycznie pobiorą tę aktualizację przy następnym połączeniu.',
  },
  'Please select a file and enter a version.': {
    EN: 'Please select a file and enter a version.',
    PL: 'Proszę wybrać plik i podać numer wersji.',
  },
  'Firmware uploaded and ready for devices.': {
    EN: 'Firmware uploaded and ready for devices.',
    PL: 'Oprogramowanie przesłane i gotowe dla urządzeń.',
  },
  'Failed to upload firmware.': {
    EN: 'Failed to upload firmware.',
    PL: 'Nie udało się przesłać oprogramowania.',
  },
  'Device Name': { EN: 'Device Name', PL: 'Nazwa urządzenia' },
  'Location': { EN: 'Location', PL: 'Lokalizacja' },
  'Connection': { EN: 'Connection', PL: 'Połączenie' },
  'Last Seen': { EN: 'Last Seen', PL: 'Ostatnio widziany' },
  'Firmware': { EN: 'Firmware', PL: 'Oprogramowanie' },
  'Uptime': { EN: 'Uptime', PL: 'Czas pracy' },
  'Network Link': { EN: 'Network Link', PL: 'Łącze sieciowe' },
  'CPU': { EN: 'CPU', PL: 'CPU' },
  'Memory (Free)': { EN: 'Memory (Free)', PL: 'Wolna pamięć' },
  'Temp': { EN: 'Temp', PL: 'Temp.' },
  'IP Address': { EN: 'IP Address', PL: 'Adres IP' },
  'Alerts': { EN: 'Alerts', PL: 'Alerty' },
  'Diagnostics': { EN: 'Diagnostics', PL: 'Diagnostyka' },
  'All Statuses': { EN: 'All Statuses', PL: 'Wszystkie statusy' },
  'Online': { EN: 'Online', PL: 'Online' },
  'Offline': { EN: 'Offline', PL: 'Offline' },
  'ONLINE': { EN: 'ONLINE', PL: 'ONLINE' },
  'OFFLINE': { EN: 'OFFLINE', PL: 'OFFLINE' },
  'Never': { EN: 'Never', PL: 'Nigdy' },

  // Shifts Page
  'Shift Management': { EN: 'Shift Management', PL: 'Zarządzanie zmianami' },
  'Configure working hours, flexible shifts, and overtime policies.': {
    EN: 'Configure working hours, flexible shifts, and overtime policies.',
    PL: 'Konfiguruj godziny pracy, zmiany elastyczne i zasady nadgodzin.',
  },
  'Create Shift': { EN: 'Create Shift', PL: 'Utwórz zmianę' },
  'Create New Shift': { EN: 'Create New Shift', PL: 'Utwórz nową zmianę' },
  'Shift Name': { EN: 'Shift Name', PL: 'Nazwa zmiany' },
  'Shift Type': { EN: 'Shift Type', PL: 'Typ zmiany' },
  'Fixed Hours (Morning/Evening/Night)': {
    EN: 'Fixed Hours (Morning/Evening/Night)',
    PL: 'Stałe godziny (Ranna/Popołudniowa/Nocna)',
  },
  'Flexible Hours': { EN: 'Flexible Hours', PL: 'Elastyczne godziny' },
  'Split Shift': { EN: 'Split Shift', PL: 'Zmiana dzielona' },
  'Rotating Shift': { EN: 'Rotating Shift', PL: 'Zmiana rotacyjna' },
  'Hours Flexible': { EN: 'Hours Flexible', PL: 'godz. elastycznych' },
  'Start Time': { EN: 'Start Time', PL: 'Czas rozpoczęcia' },
  'End Time': { EN: 'End Time', PL: 'Czas zakończenia' },
  'Session 2 Start': { EN: 'Session 2 Start', PL: 'Początek 2. części' },
  'Session 2 End': { EN: 'Session 2 End', PL: 'Koniec 2. części' },
  'Required Hours (Daily Target for Overtime/Undertime)': {
    EN: 'Required Hours (Daily Target for Overtime/Undertime)',
    PL: 'Wymagane godziny (dzienny cel dla nadgodzin/niedogodzin)',
  },
  'Advanced Rules': { EN: 'Advanced Rules', PL: 'Zasady zaawansowane' },
  'Max Late (mins)': { EN: 'Max Late (mins)', PL: 'Maks. spóźnienie (min)' },
  'Auto-Checkout Time': {
    EN: 'Auto-Checkout Time',
    PL: 'Godzina auto-wyjścia',
  },
  'OT Threshold (mins)': {
    EN: 'OT Threshold (mins)',
    PL: 'Próg nadgodzin (min)',
  },
  'Break Duration (mins)': {
    EN: 'Break Duration (mins)',
    PL: 'Czas przerwy (min)',
  },
  'Save': { EN: 'Save', PL: 'Zapisz' },
  'Shift Created': { EN: 'Shift Created', PL: 'Utworzono zmianę' },
  'New shift has been added successfully.': {
    EN: 'New shift has been added successfully.',
    PL: 'Nowa zmiana została pomyślnie dodana.',
  },
  'Failed to create shift.': {
    EN: 'Failed to create shift.',
    PL: 'Nie udało się utworzyć zmiany.',
  },
  'Shift Deleted': { EN: 'Shift Deleted', PL: 'Usunięto zmianę' },

  // Audit Logs Page
  'Audit Logs': { EN: 'Audit Logs', PL: 'Dziennik zdarzeń' },
  'Review rejected attendance scans and security events.': {
    EN: 'Review rejected attendance scans and security events.',
    PL: 'Przeglądaj odrzucone skany i zdarzenia bezpieczeństwa.',
  },
  'Timestamp': { EN: 'Timestamp', PL: 'Znacznik czasu' },
  'RFID Tag': { EN: 'RFID Tag', PL: 'Tag RFID' },
  'Rejection Reason': { EN: 'Rejection Reason', PL: 'Powód odrzucenia' },
  'Device ID': { EN: 'Device ID', PL: 'ID urządzenia' },
  'Employee ID (If matched)': {
    EN: 'Employee ID (If matched)',
    PL: 'ID pracownika (jeśli dopasowano)',
  },
  'All Reasons': { EN: 'All Reasons', PL: 'Wszystkie powody' },
  'Unknown RFID': { EN: 'Unknown RFID', PL: 'Nieznany RFID' },
  'Employee Disabled': {
    EN: 'Employee Disabled',
    PL: 'Pracownik wyłączony',
  },
  'Invalid Device': {
    EN: 'Invalid Device',
    PL: 'Nieprawidłowe urządzenie',
  },
  'Duplicate Scan': { EN: 'Duplicate Scan', PL: 'Podwójny skan' },
  'Invalid Timestamp': {
    EN: 'Invalid Timestamp',
    PL: 'Nieprawidłowy czas',
  },

  // Settings Page
  'System Settings': { EN: 'System Settings', PL: 'Ustawienia systemu' },
  'Manage global application configurations and feature flags.': {
    EN: 'Manage global application configurations and feature flags.',
    PL: 'Zarządzaj globalną konfiguracją aplikacji i funkcjami.',
  },
  'Manage official university holiday calendar.': {
    EN: 'Manage official university holiday calendar.',
    PL: 'Zarządzaj oficjalnym kalendarzem świąt uczelnianych.',
  },
  'Feature Toggles': { EN: 'Feature Toggles', PL: 'Przełączniki funkcji' },
  'Employee Self-Service Portal': {
    EN: 'Employee Self-Service Portal',
    PL: 'Portal samoobsługowy pracownika',
  },
  'Allow standard employees to log in and submit leave requests. If disabled, they will be blocked from logging in.': {
    EN: 'Allow standard employees to log in and submit leave requests. If disabled, they will be blocked from logging in.',
    PL: 'Zezwalaj pracownikom na logowanie i składanie wniosków urlopowych. Gdy wyłączone, logowanie będzie zablokowane.',
  },
  'Self-Service Portal has been enabled.': {
    EN: 'Self-Service Portal has been enabled.',
    PL: 'Portal samoobsługowy został włączony.',
  },
  'Self-Service Portal has been disabled.': {
    EN: 'Self-Service Portal has been disabled.',
    PL: 'Portal samoobsługowy został wyłączony.',
  },
  'Settings Updated': {
    EN: 'Settings Updated',
    PL: 'Zaktualizowano ustawienia',
  },
  'Failed to update settings.': {
    EN: 'Failed to update settings.',
    PL: 'Nie udało się zaktualizować ustawień.',
  },
  'USOS Integration (OAuth 1.0a)': {
    EN: 'USOS Integration (OAuth 1.0a)',
    PL: 'Integracja z USOS (OAuth 1.0a)',
  },
  'Configure the API credentials to synchronize Employees and Timetables directly from the university USOS database.': {
    EN: 'Configure the API credentials to synchronize Employees and Timetables directly from the university USOS database.',
    PL: 'Skonfiguruj dane API, aby synchronizować pracowników i plany bezpośrednio z bazy USOS.',
  },
  'USOS Base URL': { EN: 'USOS Base URL', PL: 'Bazowy URL USOS' },
  'Consumer Key': { EN: 'Consumer Key', PL: 'Klucz konsumenta (Consumer Key)' },
  'Consumer Secret': {
    EN: 'Consumer Secret',
    PL: 'Sekret konsumenta (Consumer Secret)',
  },
  'Save Credentials': { EN: 'Save Credentials', PL: 'Zapisz dane uwierzytelniające' },
  'USOS API connection settings have been saved.': {
    EN: 'USOS API connection settings have been saved.',
    PL: 'Ustawienia połączenia z USOS API zostały zapisane.',
  },
  'Failed to save USOS settings.': {
    EN: 'Failed to save USOS settings.',
    PL: 'Nie udało się zapisać ustawień USOS.',
  },
  'Sync Employees from USOS Now': {
    EN: 'Sync Employees from USOS Now',
    PL: 'Synchronizuj pracowników z USOS teraz',
  },
  'Synchronizing with USOS...': {
    EN: 'Synchronizing with USOS...',
    PL: 'Synchronizowanie z USOS...',
  },
  'USOS Sync Error': { EN: 'USOS Sync Error', PL: 'Błąd synchronizacji USOS' },
  'Failed to synchronize staff from USOS.': {
    EN: 'Failed to synchronize staff from USOS.',
    PL: 'Nie udało się zsynchronizować pracowników z USOS.',
  },
  'University Holidays Calendar': {
    EN: 'University Holidays Calendar',
    PL: 'Kalendarz świąt uczelnianych',
  },
  'Configure official university holidays. Any hours worked on these dates are automatically counted as overtime.': {
    EN: 'Configure official university holidays. Any hours worked on these dates are automatically counted as overtime.',
    PL: 'Skonfiguruj oficjalne dni wolne na uczelni. Praca w te dni jest automatycznie liczona jako nadgodziny.',
  },
  'Holiday Name': { EN: 'Holiday Name', PL: 'Nazwa święta' },
  'Add': { EN: 'Add', PL: 'Dodaj' },
  'No holidays configured yet.': {
    EN: 'No holidays configured yet.',
    PL: 'Nie skonfigurowano jeszcze żadnych świąt.',
  },
  'Holiday Saved': { EN: 'Holiday Saved', PL: 'Zapisano święto' },
  'University holiday calendar updated.': {
    EN: 'University holiday calendar updated.',
    PL: 'Zaktualizowano kalendarz świąt uczelnianych.',
  },
  'Failed to add holiday.': {
    EN: 'Failed to add holiday.',
    PL: 'Nie udało się dodać święta.',
  },
  'Holiday Removed': { EN: 'Holiday Removed', PL: 'Usunięto święto' },
  'Developer & Admin Tools': {
    EN: 'Developer & Admin Tools',
    PL: 'Narzędzia deweloperskie i administratora',
  },
  'User & HR Accounts Management': {
    EN: 'User & HR Accounts Management',
    PL: 'Zarządzanie kontami użytkowników i HR',
  },
  'Manage HR & System Accounts': {
    EN: 'Manage HR & System Accounts',
    PL: 'Zarządzaj kontami HR i systemu',
  },
  'Hardware RFID Simulator': {
    EN: 'Hardware RFID Simulator',
    PL: 'Sprzętowy symulator RFID',
  },
  'A testing utility that mimics a physical ESP32 scanner device. Use this to simulate employee card scans and test attendance logic without physical hardware.': {
    EN: 'A testing utility that mimics a physical ESP32 scanner device. Use this to simulate employee card scans and test attendance logic without physical hardware.',
    PL: 'Narzędzie testowe symulujące fizyczny czytnik ESP32. Pozwala testować skany kart i logikę obecności bez sprzętu.',
  },
  'Open Hardware Simulator': {
    EN: 'Open Hardware Simulator',
    PL: 'Otwórz symulator sprzętowy',
  },

  // RFID Simulator Page
  'RFID Simulator': { EN: 'RFID Simulator', PL: 'Symulator RFID' },
  'Test hardware integrations by simulating physical card scans.': {
    EN: 'Test hardware integrations by simulating physical card scans.',
    PL: 'Testuj integrację sprzętową symulując fizyczne skany kart.',
  },
  'Simulate Scan': { EN: 'Simulate Scan', PL: 'Symuluj skan' },
  'Hardware Device': { EN: 'Hardware Device', PL: 'Urządzenie sprzętowe' },
  'Select a device...': { EN: 'Select a device...', PL: 'Wybierz urządzenie...' },
  'Device API Key': { EN: 'Device API Key', PL: 'Klucz API urządzenia' },
  'Enter device secret API key (X-API-KEY)': {
    EN: 'Enter device secret API key (X-API-KEY)',
    PL: 'Wpisz tajny klucz API urządzenia (X-API-KEY)',
  },
  'Employee RFID Card (From Database)': {
    EN: 'Employee RFID Card (From Database)',
    PL: 'Karta RFID pracownika (z bazy danych)',
  },
  'Select an employee...': {
    EN: 'Select an employee...',
    PL: 'Wybierz pracownika...',
  },
  'Unknown Card (Trigger Error)': {
    EN: 'Unknown Card (Trigger Error)',
    PL: 'Nieznana karta (wywołaj błąd)',
  },
  'Trigger Scan': { EN: 'Trigger Scan', PL: 'Wyślij skan' },
  'Simulating...': { EN: 'Simulating...', PL: 'Symulowanie...' },
  'Instructions': { EN: 'Instructions', PL: 'Instrukcje' },

  // Common & Misc
  'Email': { EN: 'Email', PL: 'E-mail' },
  'Error': { EN: 'Error', PL: 'Błąd' },
  'Success': { EN: 'Success', PL: 'Sukces' },
  'Yes': { EN: 'Yes', PL: 'Tak' },
  'Early Leave': { EN: 'Early Leave', PL: 'Wcześniejsze wyjście' },
  'Department Attendance': { EN: 'Department Attendance', PL: 'Obecność według działów' },
  'No department attendance data available.': {
    EN: 'No department attendance data available.',
    PL: 'Brak danych obecności według działów.',
  },
  'Total': { EN: 'Total', PL: 'Razem' },
  'Import Excel': { EN: 'Import Excel', PL: 'Importuj Excel' },
  'Edit': { EN: 'Edit', PL: 'Edytuj' },
  'Edit Employee': { EN: 'Edit Employee', PL: 'Edytuj pracownika' },
  'Save Changes': { EN: 'Save Changes', PL: 'Zapisz zmiany' },
  'Employee Updated': { EN: 'Employee Updated', PL: 'Zaktualizowano pracownika' },
  'Employee details have been saved.': {
    EN: 'Employee details have been saved.',
    PL: 'Dane pracownika zostały zapisane.',
  },
  'Failed to update employee.': {
    EN: 'Failed to update employee.',
    PL: 'Nie udało się zaktualizować pracownika.',
  },
  'USOS Verification & Auto-Fill': {
    EN: 'USOS Verification & Auto-Fill',
    PL: 'Weryfikacja USOS i autouzupełnianie',
  },
  'Enter USOS ID, name, or email...': {
    EN: 'Enter USOS ID, name, or email...',
    PL: 'Wpisz ID USOS, imię lub e-mail...',
  },
  'Checking...': { EN: 'Checking...', PL: 'Sprawdzanie...' },
  'Check USOS': { EN: 'Check USOS', PL: 'Sprawdź w USOS' },
  'No matching staff record found in USOS.': {
    EN: 'No matching staff record found in USOS.',
    PL: 'Nie znaleziono pasującego pracownika w USOS.',
  },
  'USOS Check': { EN: 'USOS Check', PL: 'Sprawdzanie USOS' },
  'USOS lookup failed.': { EN: 'USOS lookup failed.', PL: 'Nie udało się wyszukać w USOS.' },
  'Click a record to fill form': {
    EN: 'Click a record to fill form',
    PL: 'Kliknij rekord, aby uzupełnić formularz',
  },
  'USOS Verified': { EN: 'USOS Verified', PL: 'Zweryfikowano w USOS' },
  'RFID Card UID (Optional)': {
    EN: 'RFID Card UID (Optional)',
    PL: 'UID karty RFID (opcjonalnie)',
  },
  'Any Registered RFID Scanner': {
    EN: 'Any Registered RFID Scanner',
    PL: 'Dowolny zarejestrowany czytnik RFID',
  },
  'Scan from RFID Device': { EN: 'Scan from RFID Device', PL: 'Skanuj z czytnika RFID' },
  'Listening... (Stop)': { EN: 'Listening... (Stop)', PL: 'Nasłuchiwanie... (Zatrzymaj)' },
  'Stop': { EN: 'Stop', PL: 'Zatrzymaj' },
  'Scan': { EN: 'Scan', PL: 'Skanuj' },
  'RFID Card Detected': { EN: 'RFID Card Detected', PL: 'Wykryto kartę RFID' },
  'Device API': { EN: 'Device API', PL: 'API urządzenia' },
  'Header': { EN: 'Header', PL: 'Nagłówek' },
  'Import Employees from Excel': {
    EN: 'Import Employees from Excel',
    PL: 'Importuj pracowników z pliku Excel',
  },
  'Upload an .xlsx or .csv file with columns: employeeNumber, firstName, lastName, department, email, rfidUid.': {
    EN: 'Upload an .xlsx or .csv file with columns: employeeNumber, firstName, lastName, department, email, rfidUid.',
    PL: 'Prześlij plik .xlsx lub .csv z kolumnami: employeeNumber, firstName, lastName, department, email, rfidUid.',
  },
  'Choose Excel / CSV File': { EN: 'Choose Excel / CSV File', PL: 'Wybierz plik Excel / CSV' },
  'Download Template': { EN: 'Download Template', PL: 'Pobierz szablon' },
  'Preview': { EN: 'Preview', PL: 'Podgląd' },
  'rows ready to import': { EN: 'rows ready to import', PL: 'wierszy gotowych do importu' },
  'Importing...': { EN: 'Importing...', PL: 'Importowanie...' },
  'Confirm Import': { EN: 'Confirm Import', PL: 'Potwierdź import' },
  'Excel Import Complete': { EN: 'Excel Import Complete', PL: 'Import z Excela zakończony' },
  'created': { EN: 'created', PL: 'utworzono' },
  'updated': { EN: 'updated', PL: 'zaktualizowano' },
  'skipped': { EN: 'skipped', PL: 'pominięto' },
  'Failed to import employees.': {
    EN: 'Failed to import employees.',
    PL: 'Nie udało się zaimportować pracowników.',
  },
  'CSV file has no data rows.': {
    EN: 'CSV file has no data rows.',
    PL: 'Plik CSV nie zawiera wierszy danych.',
  },
  'No worksheet found in Excel file.': {
    EN: 'No worksheet found in Excel file.',
    PL: 'Nie znaleziono arkusza w pliku Excel.',
  },
  'No valid employee rows found in file.': {
    EN: 'No valid employee rows found in file.',
    PL: 'Nie znaleziono poprawnych wierszy pracowników w pliku.',
  },
  'Could not parse Excel file.': {
    EN: 'Could not parse Excel file.',
    PL: 'Nie udało się odczytać pliku Excel.',
  },
};

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType>({
  lang: 'PL',
  setLang: () => {},
  t: (key: string) => key,
});

const LANG_STORAGE_KEY = 'vistula_ui_lang';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>('PL');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'EN' || saved === 'PL') {
        setLangState(saved);
      }
    }
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    }
  };

  const t = (key: string) => {
    if (translations[key]) {
      return translations[key][lang];
    }
    return key;
  };

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export const useI18n = () => useContext(I18nContext);
