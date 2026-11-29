---
name: release-management
description: Runbook paso a paso para preparar y publicar un release SemVer de bald.dog ARCADE Web (CHANGELOG.md, package.json, tag vX.Y.Z, monitoreo de GitHub Actions y verificación SLSA).
---

# Release Management Runbook (Web)

Sigue este procedimiento cuando el usuario solicite preparar o publicar un nuevo release de **bald.dog ARCADE Web**.

## 1. Preparar `CHANGELOG.md` y `package.json`
1. Revisa los cambios acumulados bajo `## [Unreleased]` en `CHANGELOG.md`.
2. Crea la nueva sección `## [X.Y.Z] - YYYY-MM-DD` moviendo los ítems correspondientes y dejando `## [Unreleased]` vacío para futuros cambios.
3. Actualiza los enlaces comparativos al final de `CHANGELOG.md`.
4. Actualiza `"version": "X.Y.Z"` en `package.json`.

## 2. Validar Calidad Localmente
```bash
npm run lint
npm test
npm run build
```

## 3. Commit y Tag SemVer
1. Haz commit de `CHANGELOG.md` y `package.json` en inglés con autoría exclusiva `cjbaezilla` (sin `Co-authored-by:`).
2. Crea y pushea el tag anotado:
```bash
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin main --tags
```

## 4. Monitorear GitHub Actions y Verificar SLSA
1. Monitorea `.github/workflows/release.yml` en GitHub (`Actions > Release Web`).
2. Verifica que el Release publicado incluya `balddog-web-wasm-vX.Y.Z.tar.gz`, su `.sha256` y que el deploy a Cloudflare Workers haya finalizado sin errores.
3. Verifica la atestación SLSA:
```bash
gh attestation verify balddog-web-wasm-vX.Y.Z.tar.gz --owner balddogarcade
```
