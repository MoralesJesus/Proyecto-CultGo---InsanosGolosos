# Publicar en el servidor (VPS)

La página está en un VPS de Hostinger (`cultgo.teaminsanos.com.mx`). En el servidor, el script `~/actualizar.sh` trae los cambios de GitHub, instala dependencias, corre las migraciones, construye el frontend y reinicia el backend.

**Automático:** cada merge a `main` corre el workflow [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml):
1. **Revisar:** pruebas del backend, linter y build del frontend. Si algo falla, no se publica.
2. **Publicar:** entra al VPS por SSH y corre `~/actualizar.sh`.

También se puede lanzar a mano desde la pestaña **Actions → Publicar en el VPS → Run workflow**. Mientras no estén los Secrets, el paso de publicar se salta sin marcar error.

**A mano** (si el automático falla o no está configurado), con tu llave SSH:
```bash
ssh -i ~/.ssh/cultgo_vps root@<IP del VPS> "~/actualizar.sh"
```

## Configurar el deploy automático (una sola vez)
Lo hace quien administra el servidor y es dueño del repositorio (los Secrets solo los puede crear el dueño o un admin).

1. En el VPS, crea una llave solo para GitHub Actions y deja que **solo pueda correr `actualizar.sh`**:
   ```bash
   ssh-keygen -t ed25519 -N "" -C github-actions-cultgo -f ~/.ssh/github_actions
   echo "command=\"$HOME/actualizar.sh\",no-port-forwarding,no-X11-forwarding,no-agent-forwarding,no-pty $(cat ~/.ssh/github_actions.pub)" >> ~/.ssh/authorized_keys
   cat ~/.ssh/github_actions        # copia TODO, de -----BEGIN a -----END
   ```
2. En GitHub: **Settings → Secrets and variables → Actions → New repository secret**:

   | Secret | Valor |
   |---|---|
   | `VPS_HOST` | IP del VPS |
   | `VPS_USUARIO` | `root` |
   | `VPS_LLAVE_SSH` | la llave privada del paso 1 |
   | `VPS_KNOWN_HOSTS` | la huella del servidor: corre `ssh-keyscan -t ed25519 <IP del VPS>` desde tu compu y comprueba con `ssh-keygen -lf` que coincide con la que muestra el servidor (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`) |
3. Borra la llave privada del servidor (ya está en GitHub): `rm ~/.ssh/github_actions ~/.ssh/github_actions.pub`
4. Prueba: **Actions → Publicar en el VPS → Run workflow**.

**Reglas:** nunca edites archivos directo en el servidor (el siguiente deploy los pisa); los cambios a la base van como migración nueva; si un cambio necesita una variable nueva en el `.env`, agrégala en el servidor **antes** del merge.
