@echo off
setlocal EnableExtensions
pushd "%~dp0" || exit /b 1
set "RS="
for /f "delims=" %%F in ('where Rscript.exe 2^>nul') do if not defined RS set "RS=%%~fF"
if not defined RS for /d %%F in ("%ProgramFiles%\R\R-*") do if exist "%%~fF\bin\Rscript.exe" set "RS=%%~fF\bin\Rscript.exe"
if not defined RS for /d %%F in ("%LOCALAPPDATA%\Programs\R\R-*") do if exist "%%~fF\bin\Rscript.exe" set "RS=%%~fF\bin\Rscript.exe"
if not defined RS for /d %%F in ("%LOCALAPPDATA%\R\R-*") do if exist "%%~fF\bin\Rscript.exe" set "RS=%%~fF\bin\Rscript.exe"
if not defined RS (
 echo Instale o R para Windows e abra este arquivo novamente.
 echo https://cran.r-project.org/bin/windows/base/
 pause
 popd
 exit /b 1
)
echo Iniciando o Olist BI. Nao feche esta janela durante o uso.
"%RS%" --vanilla iniciar.R
if errorlevel 1 (
 echo Confira a mensagem do R acima. Consulte o arquivo GUIA.md.
 pause
)
popd
endlocal
