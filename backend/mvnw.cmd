<# : batch portion
@REM ----------------------------------------------------------------------------
@REM MediSphere Maven Wrapper for Windows
@REM ----------------------------------------------------------------------------
@echo off
setlocal

set "DIR=%~dp0"
set "MAVEN_VERSION=3.9.9"
set "WRAPPER_DIR=%USERPROFILE%\.m2\wrapper\dists\apache-maven-%MAVEN_VERSION%-bin\mvn-bin"
set "MVN_CMD=%WRAPPER_DIR%\apache-maven-%MAVEN_VERSION%\bin\mvn.cmd"

if exist "%MVN_CMD%" goto runMaven

where mvn >nul 2>&1
if %ERRORLEVEL% equ 0 (
    mvn %*
    exit /b %ERRORLEVEL%
)

echo [MediSphere Maven Wrapper] Downloading Apache Maven %MAVEN_VERSION%...
powershell -NoProfile -ExecutionPolicy Bypass -Command "& { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $dest = '%USERPROFILE%\.m2\wrapper\dists\apache-maven-%MAVEN_VERSION%-bin'; New-Item -ItemType Directory -Force -Path $dest | Out-Null; $zip = Join-Path $dest 'apache-maven.zip'; if (!(Test-Path $zip)) { Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/%MAVEN_VERSION%/apache-maven-%MAVEN_VERSION%-bin.zip' -OutFile $zip }; $binDir = Join-Path $dest 'mvn-bin'; if (!(Test-Path $binDir)) { Expand-Archive -Path $zip -DestinationPath $binDir -Force }; }"

if exist "%MVN_CMD%" goto runMaven

echo [ERROR] Failed to locate or download Maven. Please install Maven or check your internet connection.
exit /b 1

:runMaven
call "%MVN_CMD%" %*
exit /b %ERRORLEVEL%
: end batch / begin powershell #>
