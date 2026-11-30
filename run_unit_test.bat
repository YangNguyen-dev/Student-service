@echo off
chcp 65001 >nul
REM ================================================================
REM  Chay Unit Test: TeacherService.inputGrades (Nhap diem hang loat)
REM  Cong cu: JUnit 5 + Mockito (qua Gradle Wrapper)
REM ================================================================
cd /d "%~dp0"
echo [1/2] Dang chay unit test...
call gradlew.bat clean test --tests "com.example.student_service.services.teacher.TeacherServiceInputGradesTest" --console=plain
set RESULT=%ERRORLEVEL%
echo.
echo [2/2] Bao cao HTML: build\reports\tests\test\index.html
if exist "build\reports\tests\test\index.html" start "" "build\reports\tests\test\index.html"
if %RESULT% NEQ 0 (
  echo KET QUA: CO TEST THAT BAI ^(exit code %RESULT%^)
) else (
  echo KET QUA: TAT CA TEST DEU PASS
)
pause
exit /b %RESULT%
