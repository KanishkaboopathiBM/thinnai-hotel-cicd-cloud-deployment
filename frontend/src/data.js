const img = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
export const HERO = img('1566073771259-6a8506099945', 1800);
export const ROOMS = [
  { id: 'courtyard', name: 'Courtyard Room', price: 6500, guests: 2, image: img('1631049307264-da0ec9d70304'), text: 'A quiet room opening onto the inner courtyard.', details: ['280 sq ft', 'Queen bed', 'Rain shower', 'Filter coffee each morning'] },
  { id: 'verandah', name: 'Verandah Suite', price: 9800, guests: 3, image: img('1590490360182-c33d57733427'), text: 'A suite with a private pillared verandah.', details: ['420 sq ft', 'King bed and day bed', 'Private verandah', 'Breakfast included'] },
  { id: 'zamindar', name: 'Zamindar Suite', price: 15500, guests: 4, image: img('1582719478250-c89cae4dc85b'), text: 'Our largest suite, with a separate sitting hall.', details: ['700 sq ft', 'King bed and two singles', 'Sitting hall', 'Breakfast and airport pickup'] },
];
