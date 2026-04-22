@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ================================================
echo       NileMix Data Backup (Database + Uploads)
echo ================================================

:: ==== إعدادات ====
set PROJECT_PATH=C:\Users\DESKTOP\Desktop\gps_server-main
set BACKUP_ROOT=C:\NileMix_Data_Backups

:: تاريخ وساعة
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "DATE=%dt:~0,4%-%dt:~4,2%-%dt:~6,2%_%dt:~8,2%-%dt:~10,2%"

set BACKUP_FOLDER=%BACKUP_ROOT%\Backup_%DATE%
mkdir "%BACKUP_FOLDER%" 2>nul

echo [%DATE%] بدء الباكب التلقائي...

:: 1. باكب الداتابيز MongoDB
echo جاري باكب قاعدة البيانات nilemix...
"C:\Users\DESKTOP\Downloads\mongodb-database-tools-windows-x86_64-100.16.0\bin\mongodump.exe" --uri="mongodb://127.0.0.1:27017/nilemix" --archive="%BACKUP_FOLDER%\nilemix_database_backup.archive" --gzip

if %errorlevel% equ 0 (
    echo ✅ باكب الداتابيز تم بنجاح
) else (
    echo ❌ خطأ في باكب الداتابيز - تأكد إن MongoDB شغال
)

:: 2. باكب مجلد uploads (incremental)
echo جاري باكب مجلد uploads...
robocopy "%PROJECT_PATH%\backend\uploads" "%BACKUP_FOLDER%\uploads" /E /XO /R:3 /W:5 /NP /NDL >nul

echo.
echo ================================================
echo ✅ الباكب اكتمل بنجاح!
echo 📁 المسار: %BACKUP_FOLDER%
echo    • داتابيز nilemix (مضغوط)
echo    • مجلد uploads (الجديد والمتغير فقط)
echo ================================================

:: فتح المجلد تلقائيًا (اختياري - ممكن تشيله بعد الجدولة)
explorer "%BACKUP_FOLDER%"

echo.
echo اضغط أي زرار للخروج...
pause >nul