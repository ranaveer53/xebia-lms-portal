@echo off
setlocal
set "MAVEN_VERSION=3.9.6"
set "MAVEN_HOME=%~dp0.mvn\apache-maven-%MAVEN_VERSION%"
set "MAVEN_ZIP=%~dp0.mvn\maven-%MAVEN_VERSION%-bin.zip"

if not defined JAVA_HOME (
    set "JAVA_HOME="
)
if not exist "%JAVA_HOME%\bin\java.exe" (
    for %%D in ("C:\Program Files\Java\jdk-22" "C:\Program Files\Java\jdk-21" "C:\Program Files\Java\jdk-17") do (
        if exist "%%~D\bin\java.exe" (
            set "JAVA_HOME=%%~D"
            goto :java_ok
        )
    )
    for /f "delims=" %%J in ('where java 2^>nul') do (
        for %%P in ("%%~dpJ..") do set "JAVA_HOME=%%~fP"
        goto :java_ok
    )
)
:java_ok

set "MAVEN_BOOT_OK="
if exist "%MAVEN_HOME%\boot\plexus-classworlds-*.jar" set "MAVEN_BOOT_OK=1"

if not exist "%MAVEN_HOME%\bin\mvn.cmd" set "MAVEN_BOOT_OK="
if not defined MAVEN_BOOT_OK (
    echo Maven wrapper: Maven not found locally. Downloading Apache Maven %MAVEN_VERSION%...
    if not exist "%~dp0.mvn" mkdir "%~dp0.mvn"
    powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri 'https://archive.apache.org/dist/maven/maven-3/%MAVEN_VERSION%/binaries/apache-maven-%MAVEN_VERSION%-bin.zip' -OutFile '%MAVEN_ZIP%'"
    if not exist "%MAVEN_ZIP%" (
        echo Error: Failed to download Maven %MAVEN_VERSION%.
        exit /b 1
    )
    echo Maven wrapper: Extracting Maven...
    powershell -Command "Expand-Archive -Path '%MAVEN_ZIP%' -DestinationPath '%~dp0.mvn\temp_extract' -Force"
    
    :: Move the extracted folder to MAVEN_HOME
    xcopy /E /I /Y "%~dp0.mvn\temp_extract\apache-maven-%MAVEN_VERSION%" "%MAVEN_HOME%" > nul
    rmdir /S /Q "%~dp0.mvn\temp_extract"
    del /Q "%MAVEN_ZIP%"
    echo Maven wrapper: Extraction complete. Maven is cached in .mvn/
)

call "%MAVEN_HOME%\bin\mvn.cmd" %*
exit /b %ERRORLEVEL%
