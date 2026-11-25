/**
 * The photographs the church gave us. Bundled rather than fetched so the app
 * still looks like itself on a cold, slow connection.
 */
export const photos = {
  banner: require('../../assets/photos/banner.jpg'),
  worship: require('../../assets/photos/worship.jpg'),
  congregation: require('../../assets/photos/congregation.jpg'),
  preacher: require('../../assets/photos/preacher.jpg'),
  service: require('../../assets/photos/service.jpg'),
  welcome: require('../../assets/photos/welcome.jpg'),
  sanctuary: require('../../assets/photos/sanctuary.jpg'),
};

export const photoList = [
  photos.worship,
  photos.congregation,
  photos.service,
  photos.welcome,
  photos.sanctuary,
  photos.preacher,
];

/** Stable pick: the same record always gets the same photograph. */
export function photoFor(seed: number | string | null | undefined) {
  if (seed === null || seed === undefined) return photos.service;
  const n = typeof seed === 'number' ? seed : seed.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return photoList[Math.abs(n) % photoList.length];
}

export default photos;
