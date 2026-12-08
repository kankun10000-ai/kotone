@echo off
cd /d "%~dp0"
start "" http://localhost:5182/prototype/
node serve.js
