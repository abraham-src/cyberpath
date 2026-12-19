# Despliegue en Cloudflare Pages con acceso por correo

CyberPath es un sitio estático: se publica gratis en **Cloudflare Pages** y se protege con **Cloudflare Access**,
que pide un código enviado por correo antes de dejar entrar. Solo pasan los correos que tú autorices.

```text
GitHub (main) ──► Acción «Publicar» (cada push y cada día 06:15 UTC)
                    ├─ npm run actualidad   (KEV, avisos de CISA, NVD)
                    ├─ npm run build
                    └─ wrangler pages deploy ──► Cloudflare Pages ──► Cloudflare Access (login por correo)
```

Los laboratorios **no** se publican: siguen ejecutándose en el equipo de cada alumno con Docker y el agente local.
La web desplegada solo habla con `http://127.0.0.1:7777`.

## 1. Cuenta y proyecto de Cloudflare Pages

1. Crea una cuenta gratuita en <https://dash.cloudflare.com/sign-up>.
2. En el panel: **Workers & Pages › Create › Pages › Use direct upload**.
3. Nombre del proyecto: `cyberpath`. Si ya está cogido, elige otro y cambia `--project-name=cyberpath` en
   `.github/workflows/deploy.yml`.
4. Sube cualquier carpeta para crear el proyecto (por ejemplo `apps/web/dist` tras `npm run build`). Las siguientes
   publicaciones las hará GitHub Actions.
5. Anota la URL que te asigna, del tipo `https://cyberpath.pages.dev` (o `https://<nombre>.pages.dev`).

## 2. Token de API y secretos de GitHub

1. En Cloudflare: **My Profile › API Tokens › Create Token › Create Custom Token**.
   - Permiso: **Account › Cloudflare Pages › Edit**. Nada más.
   - Recursos: solo tu cuenta.
2. Copia también tu **Account ID** (aparece en la página de Workers & Pages, columna derecha).
3. En GitHub: **Settings › Secrets and variables › Actions › New repository secret** y crea:
   - `CLOUDFLARE_API_TOKEN` con el token.
   - `CLOUDFLARE_ACCOUNT_ID` con el identificador de cuenta.

   Los secretos los introduces tú en GitHub; nunca se guardan en el repositorio.

4. En **Actions › Publicar › Run workflow**, lanza la primera publicación. A partir de ahí se publica sola con cada
   cambio en `main` y cada mañana, con la sección Actualidad al día.

## 3. Login por correo con Cloudflare Access

1. En el panel de Cloudflare abre **Zero Trust**. La primera vez te pide un nombre de equipo y un plan: elige
   **Free** (hasta 50 usuarios). Es posible que te pida un método de pago aunque el plan sea gratuito.
2. **Access › Applications › Add an application › Self-hosted**.
   - Nombre: `CyberPath`.
   - Dominio: `cyberpath.pages.dev` (el tuyo). Añade otro dominio público `*.cyberpath.pages.dev` para proteger
     también las vistas previas.
   - Duración de la sesión: por ejemplo, 7 días.
3. Política: **Allow**, con la regla **Include › Emails** y tu correo (y el de quien quieras invitar).
4. Método de acceso: **One-time PIN** (código por correo). Es el que viene activado por defecto.
5. Guarda y abre la URL en una ventana privada: debe pedirte el correo y un código antes de mostrar la web.

Para dar acceso a otra persona, añade su correo a la política. Para quitárselo, bórralo.

## 4. Conectar el agente local con la web desplegada

El agente solo acepta peticiones de los orígenes que conoce. Añade la URL publicada (sin barra final) al archivo
`~/.cyberpath/origins`, una por línea. En Windows, desde PowerShell:

```powershell
New-Item -ItemType Directory -Force "$HOME\.cyberpath" | Out-Null
Add-Content "$HOME\.cyberpath\origins" "https://cyberpath.pages.dev"
```

Reinicia el agente (`npm run agent`): en la cabecera aparecerá el nuevo origen. Chrome y Edge preguntarán si el sitio
puede acceder a dispositivos de tu red local: acepta para que el panel de laboratorio funcione.

## 5. Comprobaciones finales

- [ ] La URL pide correo y código; con un correo no autorizado, el acceso se deniega.
- [ ] Las salas, el buscador, el panel y el modo CTF funcionan.
- [ ] `/actualidad` muestra la fecha de hoy tras la publicación diaria.
- [ ] Con el agente y Docker en marcha, un laboratorio se inicia desde la web publicada.

## Coste

Todo lo anterior cabe en los planes gratuitos: Cloudflare Pages (publicaciones ilimitadas de sitios estáticos),
Cloudflare Access Free (hasta 50 usuarios) y GitHub Actions en repositorios públicos.
