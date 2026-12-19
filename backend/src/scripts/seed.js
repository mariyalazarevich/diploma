require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDb } = require('../db');
const User = require('../models/User');
const Service = require('../models/Service');
const PortfolioItem = require('../models/PortfolioItem');
const AvailabilitySlot = require('../models/AvailabilitySlot');
const Order = require('../models/Order');
const CalendarEvent = require('../models/CalendarEvent');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Favorite = require('../models/Favorite');
const Review = require('../models/Review');

const PASSWORD = 'Demo12345';

const localPhotos = {
  avatar: '/photos/avatar.png',
  card: [
    '/photos/photo-4166.png',
    '/photos/photo-4173.png',
    '/photos/photo-4169.png',
    '/photos/photo-4170.png',
  ],
  portfolio: [
    '/photos/photo-4167.png',
    '/photos/photo-4168.png',
    '/photos/photo-4171.png',
    '/photos/photo-4172.png',
  ],
  wedding: [
    '/photos/wedding-1.png',
    '/photos/wedding-2.png',
    '/photos/wedding-3.png',
    '/photos/wedding-4.png',
  ],
};

const photos = {
  wedding: [
    'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1200&q=80',
  ],
  portrait: [
    'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1200&q=80',
  ],
  family: [
    'https://images.unsplash.com/photo-1609220136736-443140cffec6?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1200&q=80',
  ],
  beauty: [
    'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1200&q=80',
  ],
  reportage: [
    'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80',
  ],
  video: [
    'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80',
  ],
};

function at(year, month, day, hour, minute = 0) {
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

function party(user) {
  return {
    displayName: user.profile.displayName,
    avatarUrl: user.profile.avatarUrl,
  };
}

async function main() {
  await connectDb();

  const logins = ['maria', 'alexey', 'ekaterina', 'anna', 'vladislav', 'irina'];
  const existing = await User.countDocuments({ login: { $in: logins } });
  if (existing > 0) {
    console.log(`Демо-записи уже есть (${existing} пользователей с логинами ${logins.join(', ')}). Новые не добавляла.`);
    await mongoose.disconnect();
    return;
  }

  const password = await bcrypt.hash(PASSWORD, 10);

  const [maria, alexey, ekaterina, anna, vladislav, irina] = await User.create([
    {
      login: 'maria',
      password,
      email: 'maria.ivanova@gmail.com',
      role: 'photographer',
      profile: {
        displayName: 'Мария Иванова',
        avatarUrl: localPhotos.avatar,
        bio: 'Я — фотограф, который ценит естественность и атмосферу. Снимаю людей, бизнес и красоту повседневности. Всегда стараюсь передать эмоции и создать комфортную обстановку на съемке.',
        phone: '+375 (29) 555-19-20',
        city: 'Минск',
        country: 'Беларусь',
        languages: ['русский', 'английский'],
        categories: ['Свадебная съемка', 'Семейная съемка', 'Портретная съемка', 'Предметная съемка', 'Бьюти-съемка'],
        readiness: '7–14 дней',
        resultFormat: 'Цифровые фото (JPEG)',
        bookingTerms: 'От 2 месяцев',
        ratingAvg: 4.9,
        reviewCount: 12,
      },
      settings: { theme: 'light', fontSize: 'md' },
    },
    {
      login: 'alexey',
      password,
      email: 'alexey@example.com',
      role: 'photographer',
      profile: {
        displayName: 'Алексей Орлов',
        avatarUrl: 'https://i.pravatar.cc/300?img=12',
        bio: 'Снимаю семьи и репортаж. Люблю живой свет и ненавязчивую постановку.',
        phone: '+375 29 222-33-44',
        city: 'Минск',
        country: 'Беларусь',
        languages: ['русский'],
        categories: ['Семейная съемка', 'Репортаж', 'Портретная съемка'],
        readiness: '10–14 дней',
        resultFormat: 'Цифровые фото (JPEG)',
        bookingTerms: 'От 3 недель',
        ratingAvg: 4.5,
        reviewCount: 1,
      },
      settings: { theme: 'system', fontSize: 'md' },
    },
    {
      login: 'ekaterina',
      password,
      email: 'ekaterina@example.com',
      role: 'videographer',
      profile: {
        displayName: 'Екатерина Лебедева',
        avatarUrl: 'https://i.pravatar.cc/300?img=32',
        bio: 'Видеограф. Собираю короткие фильмы о свадьбах, событиях и людях.',
        phone: '+375 33 555-66-77',
        city: 'Минск',
        country: 'Беларусь',
        languages: ['русский', 'белорусский'],
        categories: ['Свадебное видео', 'Репортаж', 'Реклама'],
        readiness: '14–21 день',
        resultFormat: 'Видео (MP4)',
        bookingTerms: 'От 1 месяца',
        ratingAvg: 5,
        reviewCount: 1,
      },
      settings: { theme: 'dark', fontSize: 'lg' },
    },
    {
      login: 'anna',
      password,
      email: 'anna@example.com',
      role: 'client',
      profile: {
        displayName: 'Анна Смирнова',
        avatarUrl: 'https://i.pravatar.cc/300?img=5',
        bio: 'Ищу фотографа на свадьбу в ноябре.',
        phone: '+375 29 444-11-22',
        city: 'Минск',
        country: 'Беларусь',
        languages: ['русский'],
      },
      settings: { theme: 'system', fontSize: 'md' },
    },
    {
      login: 'vladislav',
      password,
      email: 'vladislav@example.com',
      role: 'client',
      profile: {
        displayName: 'Владислав Марков',
        avatarUrl: 'https://i.pravatar.cc/300?img=15',
        bio: 'Нужен портрет для личного сайта.',
        phone: '+375 29 777-88-99',
        city: 'Минск',
        country: 'Беларусь',
        languages: ['русский', 'английский'],
      },
      settings: { theme: 'light', fontSize: 'sm' },
    },
    {
      login: 'irina',
      password,
      email: 'irina@example.com',
      role: 'client',
      profile: {
        displayName: 'Ирина Волкова',
        avatarUrl: 'https://i.pravatar.cc/300?img=20',
        bio: 'Семейные съёмки и небольшие праздники.',
        phone: '+375 33 101-20-30',
        city: 'Минск',
        country: 'Беларусь',
        languages: ['русский'],
      },
      settings: { theme: 'light', fontSize: 'md' },
    },
  ]);

  const [wedding, portrait, family, beauty, reportage, video] = await Service.create([
    {
      providerId: maria.id,
      title: 'Свадебная фотосессия',
      category: 'Свадебная съемка',
      description:
        'Свадебная съёмка — это живые эмоции и искренние моменты. Создаю комфортную атмосферу, чтобы вы просто были собой, а я бережно сохранила воспоминания.',
      details: 'Предоплата 30%. Выезд по Минску бесплатно, за город — оплачивается заказчиком.',
      duration: '1 час',
      departure: 'По Минску бесплатно',
      city: 'Минск',
      readiness: '7–14 дней',
      resultFormat: 'Цифровые фото (JPEG)',
      bookingTerms: 'От 2 месяцев',
      price: { amount: 80, currency: 'USD', label: '80–100 $ / час' },
      photos: localPhotos.wedding.map((url, sortOrder) => ({ url, sortOrder })),
      isActive: true,
    },
    {
      providerId: maria.id,
      title: 'Портретная съемка',
      category: 'Портретная съемка',
      description: 'Индивидуальный портрет в студии или на улице. 4 часа, отбор и цветокоррекция.',
      details: 'Готовые фото в течение 10 дней.',
      duration: '4 часа',
      departure: 'По Минску',
      city: 'Минск',
      readiness: '10 дней',
      resultFormat: 'Цифровые фото (JPEG)',
      bookingTerms: 'От 2 месяцев',
      price: { amount: 250, currency: 'USD' },
      photos: localPhotos.card.map((url, sortOrder) => ({ url, sortOrder })),
      isActive: true,
    },
    {
      providerId: alexey.id,
      title: 'Семейная съемка',
      category: 'Семейная съемка',
      description: 'Прогулка с семьёй в парке или дома. Без жёстких поз, с запасом времени на детей.',
      details: 'До 2 часов, 40 обработанных кадров.',
      duration: 'До 2 часов',
      departure: 'По Минску и области',
      city: 'Минск',
      readiness: '10–14 дней',
      resultFormat: 'Цифровые фото (JPEG)',
      bookingTerms: 'От 3 недель',
      price: { amount: 180, currency: 'USD' },
      photos: photos.family.map((url, sortOrder) => ({ url, sortOrder })),
      isActive: true,
    },
    {
      providerId: maria.id,
      title: 'Бьюти-съемка',
      category: 'Бьюти-съемка',
      description: 'Крупные планы, свет и макияж. Подходит для портфолио визажиста и личного бренда.',
      details: 'Студия на выбор заказчика.',
      duration: '2 часа',
      departure: 'Студия в Минске',
      city: 'Минск',
      readiness: '7–14 дней',
      resultFormat: 'Цифровые фото (JPEG)',
      bookingTerms: 'От 2 месяцев',
      price: { amount: 220, currency: 'USD' },
      photos: localPhotos.portfolio.map((url, sortOrder) => ({ url, sortOrder })),
      isActive: true,
    },
    {
      providerId: alexey.id,
      title: 'Репортаж',
      category: 'Репортаж',
      description: 'Съёмка мероприятия без постановки: конференции, дни рождения, корпоративы.',
      details: 'От 4 часов, исходники и отобранная серия.',
      duration: 'От 4 часов',
      departure: 'По Минску и области',
      city: 'Минск',
      readiness: '10–14 дней',
      resultFormat: 'Цифровые фото (JPEG)',
      bookingTerms: 'От 3 недель',
      price: { amount: 400, currency: 'USD' },
      photos: photos.reportage.map((url, sortOrder) => ({ url, sortOrder })),
      isActive: true,
    },
    {
      providerId: ekaterina.id,
      title: 'Свадебный фильм',
      category: 'Свадебное видео',
      description: 'Короткий фильм 3–5 минут и полная запись церемонии.',
      details: 'Монтаж 3 недели. Музыка по согласованию.',
      duration: 'Весь день',
      departure: 'По Минску, выезд по согласованию',
      city: 'Минск',
      readiness: '14–21 день',
      resultFormat: 'Видео (MP4)',
      bookingTerms: 'От 1 месяца',
      price: { amount: 900, currency: 'USD' },
      photos: photos.video.map((url, sortOrder) => ({ url, sortOrder })),
      isActive: true,
    },
  ]);

  await PortfolioItem.create([
    { ownerId: maria.id, url: localPhotos.wedding[0], kind: 'photo', pinned: true, sortOrder: 0, caption: 'Церемония' },
    { ownerId: maria.id, url: localPhotos.wedding[1], kind: 'photo', pinned: false, sortOrder: 1, caption: 'Прогулка после росписи' },
    { ownerId: maria.id, url: localPhotos.card[0], kind: 'photo', pinned: true, sortOrder: 2, caption: 'Портрет' },
    { ownerId: maria.id, url: localPhotos.wedding[2], kind: 'photo', pinned: false, sortOrder: 3, caption: 'Сборы' },
    { ownerId: maria.id, url: localPhotos.wedding[3], kind: 'photo', pinned: false, sortOrder: 4, caption: 'Лестница' },
    { ownerId: alexey.id, url: photos.family[0], kind: 'photo', pinned: true, sortOrder: 0, caption: 'Семья в парке' },
    { ownerId: alexey.id, url: photos.reportage[0], kind: 'photo', pinned: false, sortOrder: 1, caption: 'Городской репортаж' },
    { ownerId: ekaterina.id, url: photos.video[1], kind: 'video', pinned: true, sortOrder: 0, caption: 'Тизер свадебного фильма' },
    { ownerId: ekaterina.id, url: photos.video[0], kind: 'video', pinned: false, sortOrder: 1, caption: 'Фрагмент церемонии' },
  ]);

  const pendingOrder = await Order.create({
    clientId: anna.id,
    providerId: maria.id,
    serviceId: wedding.id,
    client: party(anna),
    provider: party(maria),
    serviceTitle: wedding.title,
    status: 'pending',
    startsAt: at(2026, 11, 22, 14),
    endsAt: at(2026, 11, 22, 18),
    location: 'Минск, ратуша',
    price: { amount: 800, currency: 'USD' },
    note: 'Нужен фотограф на церемонию и банкет.',
  });

  const confirmedOrder = await Order.create({
    clientId: vladislav.id,
    providerId: maria.id,
    serviceId: portrait.id,
    client: party(vladislav),
    provider: party(maria),
    serviceTitle: portrait.title,
    status: 'confirmed',
    startsAt: at(2026, 11, 9, 12),
    endsAt: at(2026, 11, 9, 16),
    location: 'Минск, студия на Немиге',
    price: { amount: 250, currency: 'USD' },
    note: 'Портрет для сайта, нейтральный фон.',
  });

  const doneFamily = await Order.create({
    clientId: irina.id,
    providerId: alexey.id,
    serviceId: family.id,
    client: party(irina),
    provider: party(alexey),
    serviceTitle: family.title,
    status: 'done',
    startsAt: at(2026, 11, 2, 11),
    endsAt: at(2026, 11, 2, 13),
    location: 'Минск, парк Горького',
    price: { amount: 180, currency: 'USD' },
    note: 'Двое детей, 4 и 7 лет.',
    delivery: {
      zip: { fileName: 'volkova-family.zip', url: 'https://example.com/files/volkova-family.zip', size: 240000000 },
      diskUrl: 'https://disk.example.com/volkova',
      diskLabel: 'Яндекс Диск',
    },
  });

  const doneBeauty = await Order.create({
    clientId: anna.id,
    providerId: maria.id,
    serviceId: beauty.id,
    client: party(anna),
    provider: party(maria),
    serviceTitle: beauty.title,
    status: 'done',
    startsAt: at(2026, 10, 12, 15),
    endsAt: at(2026, 10, 12, 17),
    location: 'Минск, студия Light',
    price: { amount: 220, currency: 'USD' },
    delivery: {
      zip: { fileName: 'smirnova-beauty.zip', url: 'https://example.com/files/smirnova-beauty.zip', size: 180000000 },
      diskUrl: '',
      diskLabel: '',
    },
  });

  const cancelledOrder = await Order.create({
    clientId: vladislav.id,
    providerId: alexey.id,
    serviceId: reportage.id,
    client: party(vladislav),
    provider: party(alexey),
    serviceTitle: reportage.title,
    status: 'cancelled',
    startsAt: at(2026, 10, 28, 10),
    endsAt: at(2026, 10, 28, 15),
    location: 'Минск, Дворец Республики',
    price: { amount: 400, currency: 'USD' },
    note: 'Мероприятие перенесли.',
  });

  const doneVideo = await Order.create({
    clientId: irina.id,
    providerId: ekaterina.id,
    serviceId: video.id,
    client: party(irina),
    provider: party(ekaterina),
    serviceTitle: video.title,
    status: 'done',
    startsAt: at(2026, 9, 6, 13),
    endsAt: at(2026, 9, 6, 20),
    location: 'Минск, усадьба',
    price: { amount: 900, currency: 'USD' },
    delivery: {
      zip: { fileName: '', url: '', size: 0 },
      diskUrl: 'https://disk.example.com/lebedeva-film',
      diskLabel: 'Google Drive',
    },
  });

  await AvailabilitySlot.create([
    {
      providerId: maria.id,
      serviceId: wedding.id,
      startsAt: at(2026, 12, 5, 12),
      endsAt: at(2026, 12, 5, 18),
      status: 'open',
    },
    {
      providerId: maria.id,
      serviceId: portrait.id,
      startsAt: confirmedOrder.startsAt,
      endsAt: confirmedOrder.endsAt,
      status: 'booked',
      orderId: confirmedOrder.id,
    },
    {
      providerId: alexey.id,
      serviceId: family.id,
      startsAt: at(2026, 12, 14, 11),
      endsAt: at(2026, 12, 14, 13),
      status: 'open',
    },
    {
      providerId: ekaterina.id,
      serviceId: video.id,
      startsAt: at(2026, 12, 20, 14),
      endsAt: at(2026, 12, 20, 20),
      status: 'open',
    },
    {
      providerId: maria.id,
      serviceId: wedding.id,
      startsAt: pendingOrder.startsAt,
      endsAt: pendingOrder.endsAt,
      status: 'open',
    },
  ]);

  await CalendarEvent.create([
    {
      providerId: maria.id,
      title: 'Съёмка: Владислав Марков',
      startsAt: confirmedOrder.startsAt,
      endsAt: confirmedOrder.endsAt,
      note: 'Портрет, студия на Немиге',
    },
    {
      providerId: maria.id,
      title: 'Подбор локации',
      startsAt: at(2026, 11, 18, 16),
      endsAt: at(2026, 11, 18, 17),
      note: 'Созвон с Анной по свадьбе',
    },
    {
      providerId: alexey.id,
      title: 'Выходной',
      startsAt: at(2026, 12, 1, 0),
      endsAt: at(2026, 12, 1, 23, 59),
      note: 'Не беру заказы',
    },
    {
      providerId: ekaterina.id,
      title: 'Монтаж фильма Волковых',
      startsAt: at(2026, 11, 25, 10),
      endsAt: at(2026, 11, 25, 16),
      note: 'Черновой монтаж',
    },
  ]);

  const chatAnna = await Conversation.create({
    participantIds: [anna.id, maria.id],
    lastMessageText: 'Свадьба 22 ноября ещё свободна?',
    lastMessageAt: at(2026, 11, 1, 18, 20),
    unread: { [String(maria.id)]: 1, [String(anna.id)]: 0 },
  });
  const chatVlad = await Conversation.create({
    participantIds: [vladislav.id, maria.id],
    lastMessageText: 'Спасибо, до встречи',
    lastMessageAt: at(2026, 11, 3, 17, 13),
    unread: { [String(maria.id)]: 0, [String(vladislav.id)]: 0 },
  });
  const chatIrina = await Conversation.create({
    participantIds: [irina.id, alexey.id],
    lastMessageText: 'Фото чудесные',
    lastMessageAt: at(2026, 11, 4, 12, 5),
    unread: { [String(alexey.id)]: 1, [String(irina.id)]: 0 },
  });
  const chatVideo = await Conversation.create({
    participantIds: [irina.id, ekaterina.id],
    lastMessageText: 'Фильм уже на диске',
    lastMessageAt: at(2026, 9, 28, 19, 40),
    unread: { [String(ekaterina.id)]: 0, [String(irina.id)]: 0 },
  });

  await Message.create([
    {
      conversationId: chatAnna.id,
      senderId: anna.id,
      text: 'Здравствуйте! Свадьба 22 ноября ещё свободна?',
      status: 'delivered',
      createdAt: at(2026, 11, 1, 18, 20),
    },
    {
      conversationId: chatVlad.id,
      senderId: vladislav.id,
      text: 'Здравствуйте! Подтвердите, пожалуйста, портрет 9 ноября в 12:00.',
      status: 'read',
      createdAt: at(2026, 11, 3, 16, 40),
    },
    {
      conversationId: chatVlad.id,
      senderId: maria.id,
      text: 'Добрый день! Да, 9 ноября свободно. Съёмка 4 часа. Заявку подтвердила.',
      status: 'read',
      createdAt: at(2026, 11, 3, 16, 55),
    },
    {
      conversationId: chatVlad.id,
      senderId: vladislav.id,
      text: 'Спасибо, до встречи',
      status: 'read',
      createdAt: at(2026, 11, 3, 17, 13),
    },
    {
      conversationId: chatIrina.id,
      senderId: irina.id,
      text: 'Фото чудесные, спасибо!',
      status: 'delivered',
      createdAt: at(2026, 11, 4, 12, 5),
    },
    {
      conversationId: chatVideo.id,
      senderId: ekaterina.id,
      text: 'Фильм уже на диске, ссылку отправила в заказе.',
      status: 'read',
      createdAt: at(2026, 9, 28, 19, 40),
    },
  ]);

  await Favorite.create([
    { userId: anna.id, targetType: 'user', targetId: maria.id },
    { userId: anna.id, targetType: 'service', targetId: wedding.id },
    { userId: vladislav.id, targetType: 'service', targetId: portrait.id },
    { userId: irina.id, targetType: 'user', targetId: alexey.id },
    { userId: irina.id, targetType: 'user', targetId: ekaterina.id },
  ]);

  const [reviewFamily, reviewBeauty, reviewVideo] = await Review.create([
    {
      authorId: irina.id,
      providerId: alexey.id,
      orderId: doneFamily.id,
      serviceId: family.id,
      serviceTitle: family.title,
      authorName: irina.profile.displayName,
      rating: 5,
      text: 'Очень тёплая съёмка. Дети не устали, кадры живые.',
      createdAt: at(2026, 11, 3, 10),
    },
    {
      authorId: anna.id,
      providerId: maria.id,
      orderId: doneBeauty.id,
      serviceId: beauty.id,
      serviceTitle: beauty.title,
      authorName: anna.profile.displayName,
      rating: 5,
      text: 'Мария — настоящий профессионал. Свет и настроение именно такие, как договаривались.',
      createdAt: at(2026, 10, 20, 14),
    },
    {
      authorId: irina.id,
      providerId: ekaterina.id,
      orderId: doneVideo.id,
      serviceId: video.id,
      serviceTitle: video.title,
      authorName: irina.profile.displayName,
      rating: 4,
      text: 'Фильм получился бережным. Хотелось чуть больше крупных планов, в остальном всё отлично.',
      createdAt: at(2026, 9, 30, 11),
    },
  ]);

  doneFamily.reviewId = reviewFamily.id;
  doneBeauty.reviewId = reviewBeauty.id;
  doneVideo.reviewId = reviewVideo.id;
  await Promise.all([doneFamily.save(), doneBeauty.save(), doneVideo.save()]);

  const counts = {
    users: 6,
    services: 6,
    portfolioItems: 9,
    availabilitySlots: 5,
    orders: 6,
    calendarEvents: 4,
    conversations: 4,
    messages: 6,
    favorites: 5,
    reviews: 3,
  };

  console.log('Добавлены демо-записи:');
  Object.entries(counts).forEach(([name, count]) => console.log(`  ${name}: ${count}`));
  console.log(`Пароль у всех пользователей: ${PASSWORD}`);
  console.log('Логины: maria, alexey, ekaterina, anna, vladislav, irina');
  console.log(`Заказы без отзыва: pending ${pendingOrder.id}, confirmed ${confirmedOrder.id}, cancelled ${cancelledOrder.id}`);

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
