import { test, expect } from '@playwright/test';
import { demoWav } from '../src/lib/audio';
test('importa diez canciones con metadatos y conserva la portada tras recargar', async ({ page }) => {
  await page.goto('/#canciones');
  const tracks = Array.from({ length: 10 }, (_, i) => ({
    name: `Canto ${i + 1} - Mi Banda.mp3`, mimeType: 'audio/mpeg', buffer: Buffer.from('ID3')
  }));
  const cover = { name: 'CANTO 9 - MI BANDA.PNG', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=', 'base64') };
  await page.getByLabel('Seleccionar audios y portadas').setInputFiles([...tracks, cover]);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('10 canciones · 1 con portada');
  await dialog.getByLabel('Ronda para este lote').selectOption('1');
  await dialog.getByRole('button', { name: 'Importar 10 canciones' }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  const row = page.locator('.song-table-row').filter({ hasText: 'Canto 9' });
  await expect(row).toContainText('Mi Banda');
  await expect(row).toContainText('NEXT LEVEL');
  await row.getByLabel('Editar Canto 9').click();
  await expect(dialog.getByLabel('Título de la canción')).toHaveValue('Canto 9');
  await expect(dialog.getByRole('img', { name: 'Revelación' })).toHaveJSProperty('naturalWidth', 1);
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByLabel('Seleccionar audios y portadas').setInputFiles(tracks);
  await expect(dialog.getByRole('button', { name: 'Importar 0 canciones' })).toBeDisabled();
});
test('proyección privada, audio del host, puntos y recuperación', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Iniciar batalla' }).click();
  const popup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Abrir pantalla', exact: true }).first().click();
  const screen = await popup;
  await expect(screen.getByRole('heading', { name: 'WARM UP' })).toBeVisible();
  await expect(screen.getByText('Un nuevo amanecer')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reproducir reto' }).click();
  await expect(screen.getByText('ESCUCHA. RECONOCE. GANA.')).toBeVisible();
  await expect.poll(() => screen.locator('.waveform i').evaluateAll(bars => bars.some(bar => parseFloat((bar as HTMLElement).style.height) > 15))).toBe(true);
  await page.getByRole('button', { name: 'Dar la palabra a Lobos' }).click();
  await page.getByLabel('Iniciar temporizador', { exact: true }).click();
  await expect(screen.locator('.stage-timer')).toBeVisible();
  await page.getByRole('button', { name: 'Correcta · +100 pts C', exact: true }).click();
  await expect(screen.getByText('+100 PTS')).toBeVisible();
  await page.reload();
  await expect(page.locator('.team-card-score').nth(1)).toContainText('100');
  await page.getByRole('button', { name: 'Sumar 100 puntos a Fénix' }).click();
  await expect(page.locator('.team-card-score').nth(2)).toContainText('100');
  await page.getByRole('button', { name: 'Restar 100 puntos a Fénix' }).click();
  await expect(page.locator('.team-card-score').nth(2)).toHaveText('0PTS');
  await page.getByRole('button', { name: 'Revelar respuesta' }).click();
  await expect(screen.getByRole('heading', { name: 'Un nuevo amanecer' })).toBeVisible();
  await screen.reload();
  await expect(screen.getByRole('heading', { name: 'Un nuevo amanecer' })).toBeVisible();
});
test('carga, guarda y reproduce un WAV real desde IndexedDB', async ({ page }) => {
  await page.goto('/#canciones');
  await page.locator('input[type=file]').first().setInputFiles({ name: 'Ensayo.wav', mimeType: 'audio/wav', buffer: Buffer.from(await demoWav(1).arrayBuffer()) });
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Importar 1 canción' }).click();
  await dialog.getByLabel('Inicio del fragmento').fill('1');
  await dialog.getByLabel('Duración del fragmento').fill('2');
  await dialog.getByRole('button', { name: 'Guardar canción' }).click();
  await page.reload();
  const row = page.locator('.song-table-row').filter({ hasText: 'Ensayo' });
  await expect(row).toContainText('00:01 → 00:03');
  await row.getByLabel('Escuchar Ensayo').click();
  await expect(row.locator('.lucide-square')).toBeVisible();
  await expect(row.locator('.lucide-play')).toBeVisible({ timeout: 7000 });
});
