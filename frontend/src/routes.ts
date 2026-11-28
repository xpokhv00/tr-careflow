export const ROUTE = {
  root: '/',
  login: '/login',
  serie: '/serie',
  serieDetail: '/serie/:id',
  pacienti: '/pacienti',
  pacientDetail: '/pacienti/:id',
  statistika: '/statistika',
  provozLu: '/provoz-lu',
  ciselniky: '/ciselniky',
  import: '/import',
  migrace: '/migrace',
} as const;

export function getSerieDetailPath(serieId: number): string {
  return `${ROUTE.serie}/${serieId}`;
}

export function getPacientDetailPath(pacientId: number): string {
  return `${ROUTE.pacienti}/${pacientId}`;
}
