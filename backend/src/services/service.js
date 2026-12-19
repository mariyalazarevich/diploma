const Service = require('../models/Service');
const User = require('../models/User');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, assertText, optionalText, save, requireProvider } = require('./documents');

function parsePrice(price) {
  if (!price || typeof price !== 'object') throw new AuthError('Укажите стоимость');
  const amount = Number(price.amount);
  if (!Number.isFinite(amount) || amount < 0) throw new AuthError('Некорректная стоимость');
  const currency = typeof price.currency === 'string' && price.currency.trim() ? price.currency.trim() : 'USD';
  const label = typeof price.label === 'string' ? price.label.trim() : '';
  return { amount, currency, label };
}

const INFO_FIELDS = ['duration', 'departure', 'city', 'readiness', 'resultFormat', 'bookingTerms'];

function parsePhotos(photos) {
  if (!Array.isArray(photos)) throw new AuthError('Фото услуги передайте массивом');
  return photos.map((photo, index) => {
    if (!photo || typeof photo.url !== 'string' || !photo.url.trim()) {
      throw new AuthError('У каждого фото нужен адрес');
    }
    const sortOrder = Number(photo.sortOrder);
    return {
      url: photo.url.trim(),
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : index,
    };
  });
}

async function findService(id) {
  assertId(id, 'Услуга не найдена');
  const service = await Service.findById(id);
  if (!service) throw new AuthError('Услуга не найдена', 404);
  return service;
}

function catalogProvider(user) {
  if (!user) return null;
  return {
    id: user.id,
    role: user.role,
    displayName: user.profile.displayName || user.login,
    avatarUrl: user.profile.avatarUrl,
    city: user.profile.city || '',
    ratingAvg: user.profile.ratingAvg,
    reviewCount: user.profile.reviewCount,
  };
}

async function withProviders(services) {
  const ids = [...new Set(services.map((service) => String(service.providerId)).filter(Boolean))];
  const users = ids.length ? await User.find({ _id: { $in: ids } }) : [];
  const byId = new Map(users.map((user) => [user.id, catalogProvider(user)]));
  return services.map((service) => ({
    ...service,
    providerId: String(service.providerId),
    provider: byId.get(String(service.providerId)) || null,
  }));
}

async function listServices(query = {}) {
  const filter = {};
  if (query.providerId) filter.providerId = assertId(query.providerId, 'Исполнитель не найден');
  if (typeof query.category === 'string' && query.category.trim()) filter.category = query.category.trim();
  if (query.active === 'all') {
    // все услуги исполнителя, включая скрытые
  } else if (query.active === 'false') {
    filter.isActive = false;
  } else {
    filter.isActive = true;
  }

  const services = await Service.find(filter).sort({ createdAt: -1 });
  return withProviders(services.map(toData));
}

async function getService(id) {
  const [service] = await withProviders([toData(await findService(id))]);
  return service;
}

async function createService(actorId, body = {}) {
  await requireProvider(actorId);
  const service = new Service({
    providerId: actorId,
    title: assertText(body.title, 'Укажите название услуги'),
    category: assertText(body.category, 'Укажите категорию'),
    description: optionalText(body.description),
    details: optionalText(body.details),
    duration: optionalText(body.duration),
    departure: optionalText(body.departure),
    city: optionalText(body.city),
    readiness: optionalText(body.readiness),
    resultFormat: optionalText(body.resultFormat),
    bookingTerms: optionalText(body.bookingTerms),
    price: parsePrice(body.price),
    photos: body.photos === undefined ? [] : parsePhotos(body.photos),
    isActive: body.isActive !== false,
  });
  await save(service);
  return toData(service);
}

async function updateService(actorId, id, body = {}) {
  await requireProvider(actorId);
  const service = await findService(id);
  if (!sameId(service.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);

  let changed = false;
  if (body.title !== undefined) {
    service.title = assertText(body.title, 'Укажите название услуги');
    changed = true;
  }
  if (body.category !== undefined) {
    service.category = assertText(body.category, 'Укажите категорию');
    changed = true;
  }
  if (body.description !== undefined) {
    service.description = optionalText(body.description);
    changed = true;
  }
  if (body.details !== undefined) {
    service.details = optionalText(body.details);
    changed = true;
  }
  for (const field of INFO_FIELDS) {
    if (body[field] !== undefined) {
      service[field] = optionalText(body[field]);
      changed = true;
    }
  }
  if (body.price !== undefined) {
    service.price = parsePrice(body.price);
    changed = true;
  }
  if (body.photos !== undefined) {
    service.photos = parsePhotos(body.photos);
    changed = true;
  }
  if (body.isActive !== undefined) {
    service.isActive = Boolean(body.isActive);
    changed = true;
  }
  if (!changed) throw new AuthError('Нет данных для обновления');

  await save(service);
  return toData(service);
}

async function deleteService(actorId, id) {
  await requireProvider(actorId);
  const service = await findService(id);
  if (!sameId(service.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);
  await service.deleteOne();
}

module.exports = {
  listServices,
  getService,
  createService,
  updateService,
  deleteService,
  findService,
};
