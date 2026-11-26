/**
 * The photographs the church gave us. Bundled rather than fetched so the app
 * still looks like itself on a cold, slow connection.
 */
export const photos = {
  banner: require('../../assets/photos/banner.jpg'),
  /** The church's own blue JOY MINISTRIES plate, used as the home header. */
  joyBanner: require('../../assets/photos/joy-banner.jpg'),
  worship: require('../../assets/photos/worship.jpg'),
  congregation: require('../../assets/photos/congregation.jpg'),
  preacher: require('../../assets/photos/preacher.jpg'),
  service: require('../../assets/photos/service.jpg'),
  welcome: require('../../assets/photos/welcome.jpg'),
  sanctuary: require('../../assets/photos/sanctuary.jpg'),
  /* Ministry portraits — one face per group, from the church's own shoot. */
  youth: require('../../assets/photos/youth.jpg'),
  youngAdults: require('../../assets/photos/young-adults.jpg'),
  women: require('../../assets/photos/women.jpg'),
  men: require('../../assets/photos/men.jpg'),
  children: require('../../assets/photos/children.jpg'),
  outreach: require('../../assets/photos/outreach.jpg'),
  worshipTeam: require('../../assets/photos/praise.jpg'),
  intercession: require('../../assets/photos/intercession.jpg'),
  media: require('../../assets/photos/media.jpg'),
};

/**
 * The photograph that belongs to a ministry. Keyed by the same ids the ministry
 * cards use, so the same group looks the same everywhere in the app.
 */
const MINISTRY_PHOTOS: Record<string, any> = {
  youth: photos.youth,
  'young-adults': photos.youngAdults,
  women: photos.women,
  men: photos.men,
  children: photos.children,
  outreach: photos.outreach,
  worship: photos.worshipTeam,
  intercessors: photos.intercession,
  media: photos.media,
};

export function ministryPhoto(id: string | null | undefined) {
  return (id && MINISTRY_PHOTOS[id]) || photos.congregation;
}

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
