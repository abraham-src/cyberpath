/* Reglas YARA de ejemplo para el laboratorio forense.
   Amplíalas tú: el objetivo es que detecten la webshell y los indicadores del incidente. */

rule Webshell_PHP_Generica
{
    meta:
        descripcion = "Webshell PHP que ejecuta comandos del parámetro de la URL"
        autor = "CyberPath"
    strings:
        $a = "system($_GET" ascii
        $b = "shell_exec($_" ascii
        $c = "passthru($_" ascii
    condition:
        any of them
}

rule Marca_SH3LL
{
    meta:
        descripcion = "Cadena que deja la webshell al ejecutarse"
    strings:
        $m = "SH3LL-OK"
    condition:
        $m
}
