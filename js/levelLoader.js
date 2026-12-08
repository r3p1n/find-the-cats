export async function loadLevels(url = './data/levels.json') {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Не вдалося завантажити рівні: ${response.status}`);
  }
  const data = await response.json();
  return data.levels;
}
