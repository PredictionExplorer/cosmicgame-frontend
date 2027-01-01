import { filmClock, galleryFilm, runningTimes } from '../galleryFilms';

const seed = '0x' + '7'.repeat(64);
describe('the gallery film programme', () => {
  it('offers the film for this seed, with the same Ink order as the player', () => {
    const films = runningTimes({
      [seed]: { light: 30.03, short: 30.03, medium: 119.7, slow: 302, gravity: 59 },
    });
    expect(galleryFilm(films, seed.slice(2), 'light')).toEqual({ cut: 'light', duration: 30.03 });
    expect(galleryFilm(films, seed, 'ink')?.cut).toBe('medium');
    expect(galleryFilm(films, seed, 'gravity')?.duration).toBe(59);
    expect(galleryFilm(films, 'a'.repeat(64), 'ink')).toBeUndefined();
    expect(filmClock(30.03)).toBe('0:30');
    expect(filmClock(119.7)).toBe('2:00');
    expect(filmClock(302)).toBe('5:02');
  });
  it('drops unknown, incomplete and invalid cuts without losing the photographs', () => {
    const films = runningTimes({
      [seed]: {
        light: -1,
        medium: '120',
        short: Infinity,
        slow: 320,
        gravity: 1,
        url: 'https://other.example/',
      },
      bad: { light: 12 },
    });
    expect(films.size).toBe(1);
    expect(films.get(seed)).toEqual({ slow: 320 });
    expect(galleryFilm(films, seed, 'gravity')).toBeUndefined();
    expect(galleryFilm(films, seed, 'ink')?.cut).toBe('slow');
    expect(galleryFilm(runningTimes([{}]), seed, 'light')).toBeUndefined();
    expect(galleryFilm(runningTimes(null), seed, 'light')).toBeUndefined();
    expect(galleryFilm(films, undefined, 'ink')).toBeUndefined();
  });
});
