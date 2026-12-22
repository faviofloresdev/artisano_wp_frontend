# Control de fuentes

La rama de trabajo es `develop`. Se versionan código, pruebas, configuración de
ejemplo y dependencias declaradas en package.json/package-lock.json.

No subir imágenes, iconos en archivos, videos, documentos del cliente, hojas de
cálculo, archivos .env privados, bases de datos, exportaciones, cachés ni
evidencias del navegador. Las exclusiones están en .gitignore.

Los medios que la aplicación necesita en public/ se conservan fuera de Git y se
restauran por separado, manteniendo sus rutas. El video del hero está en
public/images/home/hero/video/artisano-productos-hero-hd.mp4. El catálogo y la
configuración editorial actuales se restauran desde la base de datos del backend;
no se exportan al repositorio.

Los archivos JSON que importa el código, las traducciones y los fixtures
sintéticos de pruebas son fuentes; no son una copia de la base de datos local.

Los commits anteriores ya publicados contienen cinco imágenes antiguas en
public/brand. Se retiran del estado actual, sin reescribir el historial remoto.
No ejecutar force-push para eliminarlas sin coordinar antes esa operación.

La auditoría de fuentes se puede ejecutar desde la carpeta del backend:

```powershell
python scripts/audit-source-git.py --root ../artisanobites_wp_frontend
```

Para instalar: npm ci, configurar .env.local a partir de .env.example y restaurar
los medios. Las claves privadas del backend nunca deben llevar NEXT_PUBLIC_.
