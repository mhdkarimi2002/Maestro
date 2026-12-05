async function load() {
  if (typeof window==='undefined') {
    const {loadLessons} = await import('../tools/lesson-library.mjs');
    return loadLessons();
  }
  const response = await fetch('/lesson-library.json');
  if (!response.ok) throw Error('The local lesson library could not be loaded.');
  return response.json();
}

export const lessons = await load();
