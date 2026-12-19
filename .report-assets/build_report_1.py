#!/usr/bin/env python3
"""Generate the InIS lab 1 report as a DOCX file."""

import importlib.util
from pathlib import Path

ROOT = Path("/Users/marialazarevic/диплом/diplom")
ASSETS = ROOT / ".report-assets"
OUT = ROOT / "инис лаба отчет 1.docx"

spec = importlib.util.spec_from_file_location("build_report", ASSETS / "build_report.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

Document = mod.Document
Cm = mod.Cm
Pt = mod.Pt
RGBColor = mod.RGBColor
WD_ALIGN_PARAGRAPH = mod.WD_ALIGN_PARAGRAPH
set_paragraph_spacing = mod.set_paragraph_spacing
set_run_font = mod.set_run_font
add_text = mod.add_text
add_heading_styled = mod.add_heading_styled
add_caption = mod.add_caption
add_bullet = mod.add_bullet
add_code = mod.add_code
add_table = mod.add_table
configure_document = mod.configure_document


class Counters:
    def __init__(self):
        self.figure = 0
        self.listing = 0
        self.table = 0


C = Counters()


def add_image(doc, filename, caption, width_cm=16.2):
    path = ASSETS / filename
    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=8, after=2, align="center")
    run = p.add_run()
    run.add_picture(str(path), width=Cm(width_cm))
    C.figure += 1
    add_caption(doc, f"Рисунок {C.figure} – {caption}")


def add_listing(doc, code, caption):
    C.listing += 1
    add_code(doc, code, f"Листинг {C.listing} – {caption}")


def add_tbl(doc, headers, rows, widths, caption):
    add_table(doc, headers, rows, widths)
    C.table += 1
    add_caption(doc, f"Таблица {C.table} – {caption}")


def title_page(doc):
    lines = [
        "Министерство образования Республики Беларусь",
        "Учреждение образования",
        "«Белорусский государственный университет",
        "информатики и радиоэлектроники»",
        "",
        "Факультет компьютерного проектирования",
        "Кафедра инженерной психологии и эргономики",
        "",
        "Дисциплина: Интерфейсы информационных систем",
    ]
    for text in lines:
        p = doc.add_paragraph()
        set_paragraph_spacing(p, before=0, after=0, align="center")
        if text:
            run = p.add_run(text)
            set_run_font(run, size=14)

    for _ in range(4):
        p = doc.add_paragraph()
        set_paragraph_spacing(p, before=0, after=0, align="center")

    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=0, after=6, align="center")
    run = p.add_run("ОТЧЁТ")
    set_run_font(run, size=18, bold=True)

    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=0, after=6, align="center")
    run = p.add_run("по лабораторной работе №1")
    set_run_font(run, size=16, bold=True)

    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=6, after=6, align="center")
    run = p.add_run("«Полная реализация визуала веб-приложения")
    set_run_font(run, size=14, bold=True)
    run.add_break()
    run = p.add_run("для поиска фотографов и видеографов")
    set_run_font(run, size=14, bold=True)
    run.add_break()
    run = p.add_run("и бронирования съёмок»")
    set_run_font(run, size=14, bold=True)

    for _ in range(5):
        p = doc.add_paragraph()
        set_paragraph_spacing(p, before=0, after=0, align="center")

    meta = [
        "Выполнила: студентка группы 310901",
        "Лазаревич М. Д.",
        "",
        "Проверил: Усенко Ф. В.",
    ]
    for text in meta:
        p = doc.add_paragraph()
        set_paragraph_spacing(p, before=0, after=0, align="right")
        if text:
            run = p.add_run(text)
            set_run_font(run, size=14)

    for _ in range(4):
        p = doc.add_paragraph()
        set_paragraph_spacing(p, before=0, after=0, align="center")

    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=0, after=0, align="center")
    run = p.add_run("Минск 2026")
    set_run_font(run, size=14)
    doc.add_page_break()


def frame_block(doc, heading, description, image, caption, code, listing, width=16.2):
    add_heading_styled(doc, heading, 2)
    add_text(doc, description)
    add_image(doc, image, caption, width_cm=width)
    add_listing(doc, code, listing)


FRAMES = [
    {
        "heading": "6.1 Фрейм входа",
        "description": (
            "Фрейм authorization показывает карточку входа: слева фотография камеры, справа заголовок, "
            "поля логина и пароля, кнопка «Войти» и ссылки на восстановление пароля и регистрацию. "
            "В приложении этот экран собирается компонентом LoginPage внутри общей оболочки AuthShell."
        ),
        "image": "figma/01-login.png",
        "caption": "Фрейм входа в Figma",
        "code": """export function LoginPage() {
  return (
    <AuthShell>
      <h1>Добро пожаловать!</h1>
      <p className="lead">Войдите в аккаунт, чтобы продолжить</p>
      <form className="auth-form" onSubmit={onSubmit}>
        <TextField placeholder="Введите логин" aria-label="Логин" />
        <TextField
          placeholder="Введите пароль"
          aria-label="Пароль"
          type={visible ? 'text' : 'password'}
          icon={visible ? 'eye' : 'eye-off'}
        />
        <Button type="submit" block>Войти</Button>
      </form>
      <Link to="/forgot" className="quiet-link">Забыли пароль?</Link>
      <Link to="/register" className="quiet-link">Еще нет аккаунта?</Link>
    </AuthShell>
  )
}""",
        "listing": "Разметка фрейма входа",
    },
    {
        "heading": "6.2 Фрейм регистрации",
        "description": (
            "Фрейм registration повторяет ту же карточку, но содержит поля логина, почты, пароля "
            "и повтора пароля, а также выпадающий список роли: клиент, фотограф или видеограф. "
            "Экран реализован компонентом RegisterPage."
        ),
        "image": "figma/02-register.png",
        "caption": "Фрейм регистрации в Figma",
        "code": """<AuthShell>
  <h1>Добро пожаловать!</h1>
  <p className="lead">Пройдите регистрацию, чтобы продолжить</p>
  <form className="auth-form" onSubmit={onSubmit}>
    <TextField placeholder="Введите логин" aria-label="Логин" />
    <TextField placeholder="Введите адрес эл. почты" aria-label="Эл. почта" />
    <TextField placeholder="Введите пароль" type="password" icon="eye-off" />
    <TextField placeholder="Повторите пароль" type="password" icon="eye-off" />
    <div className="select">
      <button type="button" className="select__button select__button--field">
        <span>{role || 'Выберите роль'}</span>
        <Icon name="chevron-down" size={18} />
      </button>
    </div>
    <Button type="submit" block>Зарегистрироваться</Button>
  </form>
</AuthShell>""",
        "listing": "Разметка фрейма регистрации",
    },
    {
        "heading": "6.3 Фрейм восстановления доступа: ввод почты",
        "description": (
            "Первый фрейм forget password предназначен для запроса кода. На карточке остаются "
            "фотография и заголовок, а форма сокращается до поля почты и кнопки «Отправить код». "
            "Экран реализован компонентом ForgotPasswordPage."
        ),
        "image": "figma/03-forgot-email.png",
        "caption": "Фрейм запроса кода восстановления в Figma",
        "code": """<AuthShell>
  <h1>Добро пожаловать!</h1>
  <p className="lead">Восстановление аккаунта</p>
  <form className="auth-form" onSubmit={onSubmit}>
    <TextField
      placeholder="Введите адрес эл. почты"
      aria-label="Эл. почта"
      type="email"
    />
    <Button type="submit" block>Отправить код</Button>
  </form>
  <Link to="/login" className="quiet-link">Вернуться ко входу</Link>
</AuthShell>""",
        "listing": "Разметка фрейма запроса кода",
    },
    {
        "heading": "6.4 Фрейм восстановления доступа: ввод кода",
        "description": (
            "Второй фрейм forget password сохраняет ту же композицию и меняет поле на ввод "
            "шестизначного кода. Кнопка называется «Подтвердить». Экран реализован компонентом ForgotCodePage."
        ),
        "image": "figma/04-forgot-code.png",
        "caption": "Фрейм подтверждения кода в Figma",
        "code": """<AuthShell>
  <h1>Добро пожаловать!</h1>
  <p className="lead">Восстановление аккаунта</p>
  <form className="auth-form" onSubmit={onSubmit}>
    <TextField
      placeholder="Введите код"
      aria-label="Код"
      inputMode="numeric"
      maxLength={6}
    />
    <Button type="submit" block>Подтвердить</Button>
  </form>
</AuthShell>""",
        "listing": "Разметка фрейма ввода кода",
    },
    {
        "heading": "6.5 Фрейм сброса пароля",
        "description": (
            "Фрейм reset password завершает восстановление доступа. Пользователь вводит новый пароль "
            "и его повтор, после чего нажимает «Обновить пароль». Экран реализован компонентом ResetPasswordPage."
        ),
        "image": "figma/05-reset.png",
        "caption": "Фрейм сброса пароля в Figma",
        "code": """<AuthShell>
  <h1>Добро пожаловать!</h1>
  <p className="lead">Сброс пароля</p>
  <form className="auth-form" onSubmit={onSubmit}>
    <TextField placeholder="Введите пароль" type="password" icon="eye-off" />
    <TextField placeholder="Повторите пароль" type="password" icon="eye-off" />
    <Button type="submit" block>Обновить пароль</Button>
  </form>
</AuthShell>""",
        "listing": "Разметка фрейма сброса пароля",
    },
    {
        "heading": "6.6 Фрейм главной страницы",
        "description": (
            "Фрейм main page открывает публичную часть приложения. В шапке расположены логотип, "
            "навигация, поиск и вход в кабинет. Ниже находятся герой-блок с поиском, ряд направлений, "
            "карточки популярных специалистов и карточки услуг."
        ),
        "image": "figma/06-home.png",
        "caption": "Фрейм главной страницы в Figma",
        "code": """<CatalogFrame>
  <section className="hero">
    <div className="hero__copy">
      <h1>Найдите своего<br />фотографа или видеографа</h1>
      <form className="hero__search" onSubmit={(event) => void find(event)}>
        <input placeholder="Например: свадьба, портрет, реклама..." />
        <Button type="submit">Найти</Button>
      </form>
    </div>
    <aside className="hero__note">...</aside>
  </section>
  <section className="section">
    <h2>Направления</h2>
    <div className="directions">
      {directions.map((item) => (
        <Link key={item.label} to={item.to} className="direction">
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </Link>
      ))}
    </div>
  </section>
  <section className="section">
    <h2>Популярные специалисты</h2>
    <div className="card-grid">
      {photographers.map((user) => (
        <PhotographerCard key={user.id} person={photographerCardData(user, services)} />
      ))}
    </div>
  </section>
</CatalogFrame>""",
        "listing": "Разметка главной страницы",
    },
    {
        "heading": "6.7 Фрейм каталога фотографов",
        "description": (
            "Фрейм photographers показывает каталог исполнителей. Под шапкой расположены строка поиска, "
            "кнопка сброса, фильтры локации, стиля, бюджета и опыта, сортировка, сетка карточек и пагинация. "
            "Экран реализован компонентом PhotographersPage."
        ),
        "image": "figma/07-photographers.png",
        "caption": "Фрейм каталога фотографов в Figma",
        "code": """export function PhotographersPage() {
  return (
    <SpecialistsPage
      role="photographer"
      placeholder="Искать фотографов, жанры, стиль..."
      empty="Пока нет фотографов"
    />
  )
}

return (
  <CatalogFrame>
    <FilterBar placeholder={placeholder} query={query} cities={cities} styles={styles} />
    <div className="card-grid">
      {view.items.map((user) => (
        <PhotographerCard key={user.id} person={photographerCardData(user, services)} />
      ))}
    </div>
    <Pagination page={view.page} pages={view.pages} onPage={(page) => update({ page })} />
  </CatalogFrame>
)""",
        "listing": "Разметка каталога фотографов",
    },
    {
        "heading": "6.8 Фрейм каталога видеографов",
        "description": (
            "Фрейм videomakers повторяет структуру каталога фотографов. Отличаются активный пункт "
            "навигации и состав карточек: в каталоге показываются исполнители с ролью видеографа. "
            "Экран реализован компонентом VideographersPage на той же странице специалистов."
        ),
        "image": "figma/08-videographers.png",
        "caption": "Фрейм каталога видеографов в Figma",
        "code": """export function VideographersPage() {
  return (
    <SpecialistsPage
      role="videographer"
      placeholder="Искать видеографов, жанры, стиль..."
      empty="Пока нет видеографов"
    />
  )
}""",
        "listing": "Подключение каталога видеографов к общей странице специалистов",
    },
    {
        "heading": "6.9 Фрейм каталога съёмок",
        "description": (
            "Фрейм shoots использует ту же шапку и панель фильтров, но вместо карточек специалистов "
            "показывает карточки услуг: название, цену, автора, описание, превью и кнопки связи и календаря. "
            "Экран реализован компонентом ShootsPage."
        ),
        "image": "figma/09-shoots.png",
        "caption": "Фрейм каталога съёмок в Figma",
        "code": """<CatalogFrame>
  <FilterBar
    placeholder="Искать съёмки, жанры, стиль..."
    query={query}
    cities={cities}
    styles={styles}
    onChange={update}
    onReset={reset}
  />
  <div className="card-grid">
    {view.items.map((service) => (
      <ShootCard key={service.id} offer={shootCardData(service)} />
    ))}
  </div>
  <Pagination page={view.page} pages={view.pages} onPage={(page) => update({ page })} />
</CatalogFrame>""",
        "listing": "Разметка каталога съёмок",
    },
    {
        "heading": "6.10 Карточка специалиста",
        "description": (
            "Фрейм photographer card задаёт компактную карточку каталога: аватар, имя, роль, рейтинг, "
            "теги, краткое описание, кнопка связи, звезда избранного и лента фотографий. "
            "Компонент PhotographerCard используется на главной странице и в каталогах."
        ),
        "image": "figma/14-photographer-card.png",
        "caption": "Фрейм карточки специалиста в Figma",
        "width": 14.5,
        "code": """export function PhotographerCard({ person }: { person: PhotographerCardData }) {
  return (
    <article className="person-card">
      <div className="person-card__top">
        <Avatar className="avatar" src={person.avatarUrl} />
        <div className="person-card__id">
          <Link to={`/photographers/${person.id}`}>{person.name}</Link>
          <p>{person.role}</p>
          <Rating value={person.rating} count={person.reviews} />
          <div className="chips">{person.tags.map((tag) => <Chip key={tag}>{tag}</Chip>)}</div>
        </div>
        <div className="person-card__side">
          <FavoriteStar targetType="user" targetId={person.id} />
          <ContactButton participantId={person.id} />
        </div>
      </div>
      <p className="person-card__bio">{person.bio}</p>
      <PhotoRail photos={person.photos} />
    </article>
  )
}""",
        "listing": "Разметка компактной карточки специалиста",
    },
    {
        "heading": "6.11 Широкая карточка специалиста",
        "description": (
            "Фрейм photographer card extend показывает ту же карточку в широком варианте. "
            "Такой вид используется в избранном: описание занимает больше места, а лента фотографий "
            "строится с фиксированной раскладкой."
        ),
        "image": "figma/15-photographer-card-wide.png",
        "caption": "Фрейм широкой карточки специалиста в Figma",
        "width": 16.2,
        "code": """<article className={extended ? 'person-card person-card--wide' : 'person-card'}>
  ...
  <PhotoRail photos={person.photos} layout={extended ? 'fixed' : 'compact'} />
</article>

{people.map((person) => (
  <PhotographerCard key={person.id} extended starred person={person} />
))}""",
        "listing": "Широкий вариант карточки специалиста",
    },
    {
        "heading": "6.12 Карточка съёмки",
        "description": (
            "Фрейм shoot card задаёт карточку услуги: название, цена, автор, описание, кнопки "
            "«Связаться» и «Календарь», звезда избранного и ряд превью. Компонент ShootCard "
            "используется в каталоге съёмок и на главной странице."
        ),
        "image": "figma/16-shoot-card.png",
        "caption": "Фрейм карточки съёмки в Figma",
        "width": 14.5,
        "code": """export function ShootCard({ offer }: { offer: ShootCardData }) {
  return (
    <article className="person-card">
      <div className="person-card__top shoot-card__top">
        <div className="person-card__id">
          <h3><Link to={`/shoots/${offer.id}`}>{offer.title}</Link></h3>
          <p className="price">{offer.price}</p>
        </div>
        <div className="shoot-card__side">
          <FavoriteStar targetType="service" targetId={offer.id} />
          <div className="shoot-card__actions">
            <ContactButton participantId={offer.author?.id} />
            <Link to={`/booking?serviceId=${offer.id}`} className="btn btn--outline">Календарь</Link>
          </div>
        </div>
      </div>
      <p className="person-card__bio">{offer.description}</p>
      <div className="thumbs">
        {offer.photos.map((src) => <img key={src} src={src} alt="" />)}
      </div>
    </article>
  )
}""",
        "listing": "Разметка компактной карточки съёмки",
    },
    {
        "heading": "6.13 Широкая карточка съёмки",
        "description": (
            "Фрейм shoot card extend показывает услугу в широком виде для избранного. "
            "Рядом с ценой выводится пояснение, а фотографии собираются в прокручиваемую ленту."
        ),
        "image": "figma/17-shoot-card-wide.png",
        "caption": "Фрейм широкой карточки съёмки в Figma",
        "code": """{extended ? (
  <p className="price-row">
    <span className="price">{offer.price}</span>
    {offer.priceNote ? <span className="price-note">{offer.priceNote}</span> : null}
  </p>
) : (
  <p className="price">{offer.price}</p>
)}
{extended ? <PhotoRail photos={offer.photos} layout="fixed" /> : null}""",
        "listing": "Широкий вариант карточки съёмки",
    },
    {
        "heading": "6.14 Фрейм публичной страницы исполнителя",
        "description": (
            "Фрейм photographer показывает профиль специалиста: кнопку возврата, аватар, имя, рейтинг, "
            "категории, кнопку связи, обложку, описание, блок важной информации, галерею и отзывы. "
            "Экран реализован компонентом PhotographerPublicPage."
        ),
        "image": "figma/10-photographer.png",
        "caption": "Фрейм публичной страницы исполнителя в Figma",
        "code": """<Frame>
  <div className="detail-hero">
    <div>
      <BackLink to={listPath} label="К списку специалистов" />
      <Avatar src={user.profile.avatarUrl} />
      <h1>{user.profile.displayName || user.login}</h1>
      <Rating value={ratingLabel(user.profile.ratingAvg)} count={reviewCountLabel(user.profile.reviewCount)} />
      <ContactButton participantId={user.id} />
    </div>
    {images[0] ? <img className="detail-cover" src={images[0]} alt="" /> : null}
  </div>
  <div className="detail-split">
    <section>
      <h2>О фотографе</h2>
      <p>{user.profile.bio}</p>
    </section>
    <Facts items={facts} />
  </div>
  <Gallery images={images} />
  <ReviewGrid reviews={reviews} />
</Frame>""",
        "listing": "Разметка публичной страницы исполнителя",
    },
    {
        "heading": "6.15 Фрейм публичной страницы съёмки",
        "description": (
            "Фрейм shoot показывает услугу: название, цену, условия, кнопки связи и календаря, обложку, "
            "описание, автора, блок важной информации, галерею и отзывы. Экран реализован компонентом ShootPublicPage."
        ),
        "image": "figma/11-shoot.png",
        "caption": "Фрейм публичной страницы съёмки в Figma",
        "code": """<Frame>
  <div className="detail-hero detail-hero--shoot">
    <div>
      <h1>{service.title}</h1>
      <p className="detail-price">{priceLabel(service.price)}</p>
      <div className="detail-actions">
        <ContactButton participantId={provider.id} />
        <Link to={`/booking?serviceId=${service.id}`} className="btn btn--outline">
          Посмотреть календарь
        </Link>
      </div>
    </div>
    {images[0] ? <img className="detail-cover" src={images[0]} alt="" /> : null}
  </div>
  <Gallery images={images} />
  <ReviewGrid reviews={reviews} />
</Frame>""",
        "listing": "Разметка публичной страницы съёмки",
    },
    {
        "heading": "6.16 Фрейм бронирования услуги",
        "description": (
            "Фрейм booking service делит экран на две колонки. Слева расположен календарь с легендой "
            "занятости дней, справа — дата и форма заявки. Экран реализован компонентом BookingPage."
        ),
        "image": "figma/12-booking.png",
        "caption": "Фрейм бронирования услуги в Figma",
        "code": """<main className="page booking-page">
  <div>
    <h1>Бронирование услуги</h1>
    <p className="section__lead">{service.title} · {providerName}</p>
    <Calendar year={year} month={month} cells={cells} legend selectedKey={selectedKey} />
  </div>
  <div>
    <div className="booking-date">{calendarDateLabel(selected)}</div>
    <OrderForm
      title={service.title}
      slots={daySlots}
      name={user.profile.displayName || user.login}
      login={user.login}
      phone={user.profile.phone}
      location={location}
      note={note}
    />
  </div>
</main>""",
        "listing": "Разметка страницы бронирования",
    },
    {
        "heading": "6.17 Фрейм формы заявки",
        "description": (
            "Фрейм order form описывает карточку заявки отдельно от календаря. В форме есть выбор времени, "
            "имя, логин, телефон, место съёмки, комментарий и кнопки «Забронировать» и «Написать». "
            "Карточка реализована компонентом OrderForm."
        ),
        "image": "figma/13-order-form.png",
        "caption": "Фрейм формы заявки в Figma",
        "width": 10.5,
        "code": """<form className="order" onSubmit={(event) => void submit(event)}>
  <h2>{title}</h2>
  <p className="order__hint">После отправки заявка появится в бронированиях со статусом «Ожидает».</p>
  <label className="order__label">Время</label>
  <div className="select">...</div>
  <label className="order__label">Место съёмки</label>
  <TextField value={location} onChange={(event) => onLocation(event.target.value)} />
  <label className="order__label">Комментарий</label>
  <TextArea placeholder="Пожелания к съёмке" value={note} />
  <div className="order__actions">
    <Button type="submit">Забронировать</Button>
    <Link to="/account/user/messages" className="btn btn--outline">Написать</Link>
  </div>
</form>""",
        "listing": "Разметка формы заявки",
    },
    {
        "heading": "6.18 Фрейм профиля фотографа",
        "description": (
            "Фрейм personal page (photographer) открывает кабинет исполнителя. Слева находится боковое меню, "
            "справа — аватар, имя, рейтинг, категории, описание, личные данные и блок «О себе». "
            "Экран реализован компонентом ProfilePage внутри AccountShell."
        ),
        "image": "figma/18-ph-profile.png",
        "caption": "Фрейм профиля фотографа в Figma",
        "code": """<AccountShell role="photographer">
  <article className="profile-hero">
    <div className="avatar-edit">
      {profile.avatarUrl ? <img src={profile.avatarUrl} alt="" /> : null}
    </div>
    <h1>{title}</h1>
    <p className="role-label">{roleLabel[user.role]}</p>
  </article>
  <div className="split">
    <section className="panel">
      <h2>Личная информация</h2>
    </section>
    <section className="panel panel--about">
      <h2>О себе</h2>
    </section>
  </div>
</AccountShell>""",
        "listing": "Разметка профиля фотографа",
    },
    {
        "heading": "6.19 Фрейм портфолио",
        "description": (
            "Фрейм portfolio (photographer) показывает закреплённые работы отдельно от остальных. "
            "У каждой плитки есть меню закрепления и удаления, внизу расположена кнопка «Добавить». "
            "Экран реализован компонентом PortfolioPage."
        ),
        "image": "figma/19-ph-portfolio.png",
        "caption": "Фрейм портфолио фотографа в Figma",
        "code": """<AccountShell role="photographer">
  <div className="portfolio">
    <h1><Icon name="pin" /> Закрепленные</h1>
    <div className="photo-grid">
      {pinned.map((tile) => (
        <PhotoTile key={tile.id} src={tile.url} pinned />
      ))}
    </div>
    <div className="photo-grid">
      {rest.map((tile) => (
        <PhotoTile key={tile.id} src={tile.url} pinned={false} />
      ))}
    </div>
    <button type="button" className="add-fab">
      <Icon name="add-ring" /> Добавить
    </button>
  </div>
</AccountShell>""",
        "listing": "Разметка страницы портфолио",
    },
    {
        "heading": "6.20 Фрейм бронирований фотографа",
        "description": (
            "Фрейм bookings (photographer) показывает список заказов с вкладками статусов. "
            "Карточка содержит клиента, услугу, дату, место, цену, статус и действия подтверждения "
            "или отклонения. Экран реализован компонентами BookingsPage и BookingBoard."
        ),
        "image": "figma/20-ph-bookings.png",
        "caption": "Фрейм бронирований фотографа в Figma",
        "code": """<section className="bookings">
  <h1>Бронирования и заказы</h1>
  <div className="tabs">
    {tabs.map((item) => (
      <button key={item.id} className={tab === item.id ? 'is-active' : ''}>{item.label}</button>
    ))}
  </div>
  <article className="booking-card">
    <strong>{peer.displayName}</strong>
    <p className="booking-card__service">{item.serviceTitle}</p>
    <StatusBadge status={item.status} />
    <Button variant="primary">Подтвердить</Button>
    <Button variant="ghost">Отклонить</Button>
  </article>
</section>""",
        "listing": "Разметка списка заказов фотографа",
    },
    {
        "heading": "6.21 Фрейм бронирований фотографа с материалами",
        "description": (
            "Второй фрейм bookings (photographer) показывает завершённый заказ в раскрытом виде. "
            "Под карточкой появляются действия прикрепления ZIP-файла или ссылки на диск. "
            "Это состояние реализовано в BookingBoard для заказа со статусом done."
        ),
        "image": "figma/21-ph-bookings-2.png",
        "caption": "Фрейм раскрытого завершённого заказа фотографа в Figma",
        "code": """const canDeliver = role === 'photographer' && item.status === 'done'
const open = canDeliver && openId === item.id

{canDeliver ? (
  <button
    type="button"
    className={open ? 'booking-card__expand is-open' : 'booking-card__expand'}
    onClick={() => setOpenId(open ? null : item.id)}
  >
    <Icon name="chevron-down" />
  </button>
) : null}""",
        "listing": "Раскрытие карточки завершённого заказа",
    },
    {
        "heading": "6.22 Фрейм чата фотографа",
        "description": (
            "Фрейм chat (photographer) делит область кабинета на список диалогов и переписку. "
            "В шапке диалога видны собеседник и связанная съёмка, ниже идут сообщения и поле ввода. "
            "Экран реализован компонентами ChatPage и ChatPanel."
        ),
        "image": "figma/22-ph-chat.png",
        "caption": "Фрейм переписки фотографа в Figma",
        "code": """<section className="chat">
  <aside className="chat__list">
    {chats.map((chat) => (
      <button key={chat.id} className={selectedId === chat.id ? 'chat-item is-active' : 'chat-item'}>
        <strong>{chat.name}</strong>
        <small>{chat.preview}</small>
      </button>
    ))}
  </aside>
  <div className="thread">
    <header className="thread__head"><strong>{peerTitle}</strong></header>
    <div className="thread__messages">
      {messages.map((message) => (
        <div className={message.senderId === currentUserId ? 'bubble bubble--me' : 'bubble'}>
          <p>{message.text}</p>
        </div>
      ))}
    </div>
    <form className="composer">
      <input placeholder="Сообщение..." />
      <button type="submit" className="composer__send"><Icon name="send" /></button>
    </form>
  </div>
</section>""",
        "listing": "Разметка экрана переписки",
    },
    {
        "heading": "6.23 Фрейм пустого состояния чата",
        "description": (
            "Фрейм chat 1 state (photographer) показывает чат без выбранного диалога. "
            "Список слева остаётся на месте, а справа выводится иллюстрация и текст «Проверьте свои чаты». "
            "Пустое состояние реализовано в ChatPanel."
        ),
        "image": "figma/23-ph-chat-empty.png",
        "caption": "Фрейм пустого состояния чата в Figma",
        "code": """{selectedId ? (
  <div className="thread">...</div>
) : (
  <div className="thread thread--empty">
    <img src={photos.chatEmpty} alt="" />
    <p>{emptyThread}</p>
  </div>
)}""",
        "listing": "Пустое состояние области переписки",
    },
    {
        "heading": "6.24 Фрейм списка съёмок фотографа",
        "description": (
            "Фрейм shoots (photographer) показывает собственные услуги исполнителя широкими карточками. "
            "У карточки есть кнопки редактирования и добавления окошек, галерея и кнопка создания новой съёмки. "
            "Экран реализован компонентом PhotographerShootsPage."
        ),
        "image": "figma/24-ph-shoots.png",
        "caption": "Фрейм списка съёмок фотографа в Figma",
        "code": """<AccountShell role="photographer">
  <div className="mine-shoots">
    <h1>Мои съемки</h1>
    {shoots.map((shoot) => (
      <article key={shoot.id} className="person-card person-card--wide mine-card">
        <h3><Link to={`/shoots/${shoot.id}`}>{shoot.title}</Link></h3>
        <Link to={`/account/photographer/shoots/${shoot.id}/edit`} className="btn">
          Редактировать
        </Link>
      </article>
    ))}
  </div>
</AccountShell>""",
        "listing": "Разметка списка собственных съёмок",
    },
    {
        "heading": "6.25 Фрейм формы съёмки",
        "description": (
            "Фрейм shoots form (photographer) содержит форму создания и редактирования услуги: "
            "тип, стоимость, местоположение, описание, фотографии и кнопки отмены и сохранения. "
            "Экран реализован компонентом ShootFormPage."
        ),
        "image": "figma/25-ph-shoot-form.png",
        "caption": "Фрейм формы съёмки в Figma",
        "code": """<form className="shoot-form" onSubmit={(event) => void save(event)}>
  <p className="shoot-form__lead">{id ? 'Редактирование съемки' : 'Добавление съемки'}</p>
  <FieldSelect label="Тип съёмки" value={draft.title} options={shootTypes} />
  <TextField aria-label="Стоимость" value={draft.price} />
  <TextArea aria-label="Описание" value={draft.description} />
  <div className="shoot-form__photos">
    {draft.photos.map((src) => <img key={src} src={src} alt="" />)}
    <button type="button" className="shoot-form__add">Добавить</button>
  </div>
  <Button type="submit">Сохранить</Button>
</form>""",
        "listing": "Разметка формы создания съёмки",
    },
    {
        "heading": "6.26 Фрейм календаря: события",
        "description": (
            "Фрейм calendar event (photographer) показывает месяц, ближайшие записи и боковую карточку события. "
            "Переключатель стоит на вкладке «События». Экран реализован компонентом PhotographerCalendarPage."
        ),
        "image": "figma/26-ph-calendar-event.png",
        "caption": "Фрейм календаря фотографа во вкладке событий в Figma",
        "code": """<div className="calendar-page">
  <Calendar year={year} month={month} cells={cells} selectedKey={selectedKey} />
  <h2>Ближайшие записи</h2>
  <div className="calendar-switch" role="tablist">
    <button className={view === 'events' ? 'is-active' : ''}>События</button>
    <button className={view === 'intervals' ? 'is-active' : ''}>Интервалы</button>
  </div>
  <form className="event-card">
    <h3>Новое событие</h3>
    <TextField aria-label="Название события" />
    <Button type="submit">Сохранить</Button>
  </form>
</div>""",
        "listing": "Разметка календаря во вкладке событий",
    },
    {
        "heading": "6.27 Фрейм календаря: интервалы",
        "description": (
            "Фрейм calendar interval (photographer) сохраняет календарь и ближайшие записи, "
            "но справа открывает вкладку свободных окон: тип съёмки, список интервалов и кнопку добавления. "
            "Это второе состояние той же страницы календаря."
        ),
        "image": "figma/27-ph-calendar-interval.png",
        "caption": "Фрейм календаря фотографа во вкладке интервалов в Figma",
        "code": """<form className="event-card">
  <h3>Свободные интервалы</h3>
  <OptionSelect label="Тип съемки" value={serviceTitle} options={services.map((item) => item.title)} />
  <ul className="interval-list">
    {daySlots.map((slot) => (
      <li key={slot.id} className="interval-row">
        {formatTime(slot.startsAt)} – {formatTime(slot.endsAt)}
      </li>
    ))}
  </ul>
  <Button type="submit">Сохранить</Button>
</form>""",
        "listing": "Разметка вкладки свободных интервалов",
    },
    {
        "heading": "6.28 Фрейм отзывов фотографа",
        "description": (
            "Фрейм reviews (photographer) показывает отзывы клиентов о съёмках исполнителя. "
            "В реализации отзывы выводятся карточками с именем автора, оценкой, датой и текстом."
        ),
        "image": "figma/28-ph-reviews.png",
        "caption": "Фрейм отзывов в кабинете фотографа в Figma",
        "code": """<AccountShell role="photographer">
  <header className="page-head">
    <h1>Отзывы</h1>
    <p>Отзывы клиентов о ваших съёмках</p>
  </header>
  <div className="quote-grid quote-grid--account">
    {reviews.map((review) => (
      <article key={review.id} className="quote-card">
        <h3>{review.authorName}</h3>
        <Rating value={review.rating.toFixed(1)} count={reviewDate(review.createdAt)} />
        <p>{review.text}</p>
      </article>
    ))}
  </div>
</AccountShell>""",
        "listing": "Разметка страницы отзывов фотографа",
    },
    {
        "heading": "6.29 Фрейм настроек фотографа",
        "description": (
            "Фрейм settings (photographer) содержит блок аккаунта с логином, почтой, телефоном и паролем, "
            "а также кнопки сохранения и выхода. В макете дополнительно показаны переключатели уведомлений "
            "и видимости профиля; в реализации сохранены поля аккаунта и выход из системы."
        ),
        "image": "figma/29-ph-settings.png",
        "caption": "Фрейм настроек фотографа в Figma",
        "code": """<form className="settings" onSubmit={(event) => void save(event)}>
  <header className="page-head">
    <h1>Настройки</h1>
    <p>Данные аккаунта</p>
  </header>
  <section className="panel">
    <h2>Аккаунт</h2>
    <TextField value={login} aria-label="Логин" />
    <TextField value={email} aria-label="Эл. почта" />
    <TextField value={phone} aria-label="Телефон" />
    <TextField value={password} type="password" aria-label="Новый пароль" />
  </section>
  <Button type="submit">Сохранить</Button>
  <button type="button" className="btn btn--danger">Выйти из аккаунта</button>
</form>""",
        "listing": "Разметка страницы настроек",
    },
    {
        "heading": "6.30 Фрейм профиля клиента",
        "description": (
            "Фрейм personal page (user) использует кабинет клиента: в меню есть избранное, "
            "а в основной области показаны личные данные, блок «О себе» и интересующие виды съёмок. "
            "Экран реализован тем же компонентом ProfilePage с ролью user."
        ),
        "image": "figma/30-user-profile.png",
        "caption": "Фрейм профиля клиента в Figma",
        "code": """export function UserProfilePage() {
  return <ProfilePage role="user" />
}

const userNav = [
  { to: '/account/user', label: 'Мой профиль', icon: 'profile', end: true },
  { to: '/account/user/bookings', label: 'Бронирования', icon: 'bookings' },
  { to: '/account/user/favorites', label: 'Избранное', icon: 'star' },
  { to: '/account/user/messages', label: 'Сообщения', icon: 'chat' },
  { to: '/account/user/reviews', label: 'Отзывы', icon: 'reviews' },
  { to: '/account/user/settings', label: 'Настройки', icon: 'settings' },
]""",
        "listing": "Подключение профиля клиента и меню кабинета",
    },
    {
        "heading": "6.31 Фрейм бронирований клиента",
        "description": (
            "Фрейм bookings (user) показывает заказы клиента с теми же вкладками статусов. "
            "Для ожидающего и подтверждённого заказа доступны кнопки «Написать» и «Отменить». "
            "Экран реализован компонентом BookingsPage с ролью user."
        ),
        "image": "figma/31-user-bookings.png",
        "caption": "Фрейм бронирований клиента в Figma",
        "code": """export function UserBookingsPage() {
  return <BookingsPage role="user" />
}

{item.status === 'confirmed' && role === 'user' ? (
  <>
    <Link to={messagesTo} className="btn btn--ghost">Написать</Link>
    <Button variant="danger" onClick={() => void onStatus(item.id, 'cancelled')}>
      Отменить
    </Button>
  </>
) : null}""",
        "listing": "Разметка действий в карточке заказа клиента",
    },
    {
        "heading": "6.32 Фрейм бронирований клиента с материалами",
        "description": (
            "Фрейм bookings extended (user) показывает завершённый заказ с прикреплёнными материалами "
            "и кнопкой «Оставить отзыв». В реализации завершённый заказ раскрывает ссылки на файлы, "
            "а отзыв открывается отдельной формой."
        ),
        "image": "figma/32-user-bookings-extended.png",
        "caption": "Фрейм завершённого заказа клиента в Figma",
        "code": """{item.status === 'done' && role === 'user' && onReview ? (
  <Button variant="outline" onClick={() => onReview(item)}>
    Оставить отзыв
  </Button>
) : null}

{item.delivery?.zip || item.delivery?.diskUrl ? (
  <div className="booking-delivery">
    {item.delivery.zip ? <span>{item.delivery.zip}</span> : null}
    {item.delivery.diskUrl ? <span>{item.delivery.diskUrl}</span> : null}
  </div>
) : null}""",
        "listing": "Отображение материалов и кнопки отзыва у завершённого заказа",
    },
    {
        "heading": "6.33 Фрейм избранного",
        "description": (
            "Фрейм favorites (user) показывает сохранённых специалистов и съёмки широкими карточками "
            "с заполненной звездой. Экран реализован компонентом FavoritesPage."
        ),
        "image": "figma/33-user-favorites.png",
        "caption": "Фрейм избранного клиента в Figma",
        "code": """<AccountShell role="user">
  <h1>Избранное</h1>
  <div className="stack stack--favorites">
    {people.map((person) => (
      <PhotographerCard key={person.id} extended starred person={person} />
    ))}
    {offers.map((offer) => (
      <ShootCard key={offer.id} extended starred offer={offer} />
    ))}
  </div>
</AccountShell>""",
        "listing": "Разметка страницы избранного",
    },
    {
        "heading": "6.34 Фрейм чата клиента",
        "description": (
            "Фрейм chat (user) повторяет композицию чата фотографа, но использует меню кабинета клиента. "
            "Список диалогов и переписка собраны тем же компонентом ChatPanel."
        ),
        "image": "figma/34-user-chat.png",
        "caption": "Фрейм переписки клиента в Figma",
        "code": """export function UserChatPage() {
  return <ChatPage role="user" />
}

<AccountShell role={role}>
  <ChatPanel
    chats={chats}
    selectedId={selectedId}
    peerTitle={peer?.profile.displayName || peer?.login || 'Диалог'}
    messages={messages}
    currentUserId={user.id}
  />
</AccountShell>""",
        "listing": "Подключение чата в кабинете клиента",
    },
    {
        "heading": "6.35 Фрейм отзывов клиента",
        "description": (
            "Фрейм reviews (user) показывает отзывы, которые клиент уже оставил исполнителям. "
            "Карточка содержит имя исполнителя, услугу, дату, оценку и текст. "
            "Экран реализован компонентом UserReviewsPage."
        ),
        "image": "figma/35-user-reviews.png",
        "caption": "Фрейм отзывов клиента в Figma",
        "code": """<AccountShell role="user">
  <header className="page-head">
    <h1>Отзывы</h1>
    <p>Отзывы, которые вы оставили исполнителям</p>
  </header>
  {reviews.map((review) => (
    <article key={review.id} className="review-card">
      <strong>{provider?.profile.displayName || 'Исполнитель'}</strong>
      <p>{review.serviceTitle} · {reviewDate(review.createdAt)}</p>
      <p>{review.text}</p>
    </article>
  ))}
</AccountShell>""",
        "listing": "Разметка списка отзывов клиента",
    },
    {
        "heading": "6.36 Фрейм формы отзыва",
        "description": (
            "Фрейм leave review (user) описывает отдельный экран оставления отзыва: данные завершённой съёмки, "
            "текст, характеристики и оценку. В реализации форма открывается из завершённого заказа "
            "и содержит оценку и текст отзыва."
        ),
        "image": "figma/36-leave-review.png",
        "caption": "Фрейм формы отзыва в Figma",
        "code": """{reviewOrder ? (
  <form className="panel panel--spaced" onSubmit={(event) => { event.preventDefault(); void sendReview() }}>
    <h2>Отзыв о съёмке «{reviewOrder.serviceTitle}»</h2>
    <select value={rating} aria-label="Оценка">
      {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value}</option>)}
    </select>
    <textarea
      rows={4}
      value={text}
      placeholder="Расскажите, как прошла съёмка"
      aria-label="Текст отзыва"
    />
    <button type="submit" className="btn">Сохранить отзыв</button>
  </form>
) : null}""",
        "listing": "Разметка формы оставления отзыва",
    },
    {
        "heading": "6.37 Фрейм настроек клиента",
        "description": (
            "Фрейм settings (user) повторяет настройки аккаунта клиента: логин, почта, телефон, пароль, "
            "сохранение и выход. Экран реализован компонентом SettingsPage с ролью user."
        ),
        "image": "figma/37-user-settings.png",
        "caption": "Фрейм настроек клиента в Figma",
        "code": """export function UserSettingsPage() {
  return <SettingsPage role="user" />
}

export function PhotographerSettingsPage() {
  return <SettingsPage role="photographer" />
}""",
        "listing": "Подключение общей страницы настроек для двух кабинетов",
    },
]


def build():
    doc = Document()
    configure_document(doc)
    title_page(doc)

    add_heading_styled(doc, "1 Цель работы", 1)
    add_text(
        doc,
        "Целью лабораторной работы является полная реализация визуала веб-приложения дипломного проекта. "
        "Необходимо перенести готовые фреймы макета из Figma в работающий клиентский интерфейс: "
        "публичные страницы, формы авторизации, кабинеты клиента и исполнителя, а также связанные "
        "с ними карточки, календарь, чат и формы.",
    )

    add_heading_styled(doc, "2 Задание", 1)
    add_text(
        doc,
        "Реализовать пользовательский интерфейс приложения для поиска фотографов и видеографов "
        "и бронирования съёмок по готовому макету. В ходе работы необходимо:",
    )
    add_bullet(doc, "воспроизвести все готовые фреймы макета в клиентском приложении;")
    add_bullet(doc, "сохранить композицию экранов, сетку, типографику и цветовую палитру;")
    add_bullet(doc, "собрать повторяющиеся элементы в общие компоненты: шапку, карточки, кабинет и формы;")
    add_bullet(doc, "подключить графические материалы: иконки, фотографии, аватары и иллюстрации;")
    add_bullet(doc, "описать хранение графических материалов в проекте;")
    add_bullet(doc, "обеспечить переходы между экранами через маршруты приложения.")

    add_heading_styled(doc, "3 Средства реализации", 1)
    add_text(
        doc,
        "Макет подготовлен в Figma. Клиентская часть написана на React и TypeScript, сборка выполняется "
        "Vite. Маршрутизация реализована через React Router. Стили собраны в одном файле global.css "
        "и опираются на CSS-переменные палитры. Шрифт интерфейса — Raleway.",
    )
    add_tbl(
        doc,
        ["Средство", "Назначение"],
        [
            ["Figma", "Макет фреймов, палитра, иконки и фотографии"],
            ["React, TypeScript", "Компоненты экранов и повторно используемых блоков"],
            ["Vite", "Сборка клиента и раздача статических файлов"],
            ["React Router", "Маршруты публичных страниц, авторизации и кабинетов"],
            ["CSS", "Сетка, состояния элементов и адаптация блоков макета"],
        ],
        [5.0, 11.2],
        "Средства реализации визуала",
    )

    add_heading_styled(doc, "4 Макет в Figma", 1)
    add_text(
        doc,
        "Готовые экраны собраны на странице main page файла diploma. Основные фреймы имеют размер "
        "1280×832. Отдельно вынесены карточки каталога и форма заявки. Палитра макета задана группой Colors "
        "и перенесена в CSS-переменные приложения.",
    )
    add_image(doc, "figma/00-colors.png", "Палитра макета в Figma", width_cm=12.0)
    add_listing(
        doc,
        """:root {
  --ink: #173e56;
  --ink-soft: #2f4156;
  --muted: #567c8d;
  --line: #c8d9e6;
  --plate: #e6eef3;
  --beige: #f7e1d3;
  --ochre: #efb058;
  --font: 'Raleway', sans-serif;
}""",
        "Цветовые и типографические переменные интерфейса",
    )
    add_image(doc, "figma/overview-frames.png", "Готовые фреймы страниц в Figma", width_cm=16.2)
    add_image(doc, "figma/overview-cards.png", "Готовые фреймы карточек каталога в Figma", width_cm=16.2)

    add_heading_styled(doc, "4.1 Краткое описание фреймов", 2)
    add_text(
        doc,
        "Ниже перечислены все готовые фреймы макета и соответствующие им экраны приложения.",
    )
    add_tbl(
        doc,
        ["Фрейм Figma", "Назначение", "Реализация"],
        [
            ["authorization", "Вход в аккаунт", "LoginPage"],
            ["registration", "Регистрация и выбор роли", "RegisterPage"],
            ["forget password", "Запрос кода на почту", "ForgotPasswordPage"],
            ["forget password", "Ввод кода восстановления", "ForgotCodePage"],
            ["reset password", "Установка нового пароля", "ResetPasswordPage"],
            ["main page", "Главная страница с поиском и подборками", "HomePage"],
            ["photographers", "Каталог фотографов", "PhotographersPage"],
            ["videomakers", "Каталог видеографов", "VideographersPage"],
            ["shoots", "Каталог съёмок", "ShootsPage"],
            ["photographer card", "Компактная карточка специалиста", "PhotographerCard"],
            ["photographer card extend", "Широкая карточка специалиста", "PhotographerCard extended"],
            ["shoot card", "Компактная карточка съёмки", "ShootCard"],
            ["shoot card extend", "Широкая карточка съёмки", "ShootCard extended"],
            ["photographer", "Публичная страница исполнителя", "PhotographerPublicPage"],
            ["shoot", "Публичная страница съёмки", "ShootPublicPage"],
            ["booking service", "Календарь бронирования", "BookingPage"],
            ["order form", "Форма заявки на съёмку", "OrderForm"],
            ["personal page (photographer)", "Профиль исполнителя", "ProfilePage"],
            ["portfolio (photographer)", "Портфолио исполнителя", "PortfolioPage"],
            ["bookings (photographer)", "Список заказов исполнителя", "BookingsPage"],
            ["bookings (photographer)", "Завершённый заказ с материалами", "BookingBoard"],
            ["chat (photographer)", "Переписка исполнителя", "ChatPage"],
            ["chat 1 state (photographer)", "Чат без выбранного диалога", "ChatPanel"],
            ["shoots (photographer)", "Список собственных съёмок", "PhotographerShootsPage"],
            ["shoots form (photographer)", "Создание и редактирование съёмки", "ShootFormPage"],
            ["calendar event (photographer)", "Календарь, вкладка событий", "PhotographerCalendarPage"],
            ["calendar interval (photographer)", "Календарь, вкладка интервалов", "PhotographerCalendarPage"],
            ["reviews (photographer)", "Отзывы о съёмках исполнителя", "PhotographerReviewsPage"],
            ["settings (photographer)", "Настройки исполнителя", "SettingsPage"],
            ["personal page (user)", "Профиль клиента", "ProfilePage"],
            ["bookings (user)", "Список заказов клиента", "BookingsPage"],
            ["bookings extended (user)", "Завершённый заказ клиента", "BookingBoard"],
            ["favorites (user)", "Избранные специалисты и съёмки", "FavoritesPage"],
            ["chat (user)", "Переписка клиента", "ChatPage"],
            ["reviews (user)", "Отзывы, оставленные клиентом", "UserReviewsPage"],
            ["leave review (user)", "Форма оставления отзыва", "BookingsPage"],
            ["settings (user)", "Настройки клиента", "SettingsPage"],
        ],
        [5.4, 6.0, 4.8],
        "Соответствие фреймов макета экранам приложения",
    )

    add_heading_styled(doc, "5 Общие элементы интерфейса", 1)
    add_text(
        doc,
        "Повторяющиеся части макета вынесены в общие компоненты. Публичные страницы используют шапку Header. "
        "Экраны входа собраны в AuthShell. Кабинеты клиента и исполнителя используют AccountShell "
        "с разным набором пунктов меню. Маршруты всех экранов объявлены в App.tsx.",
    )
    add_listing(
        doc,
        """<header className="header">
  <NavLink to="/" className="logo" end>
    <Icon name="logo" size={28} />
    <span>logo</span>
  </NavLink>
  <nav className="header-nav">
    {links.map((link) => (
      <NavLink key={link.to} to={link.to}>{link.label}</NavLink>
    ))}
  </nav>
  <form className="header-search" role="search">
    <Icon name="search" />
    <input placeholder="Поиск..." aria-label="Поиск" />
  </form>
</header>""",
        "Разметка общей шапки публичных страниц и кабинетов",
    )
    add_listing(
        doc,
        """export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="auth">
      <section className="auth__card">
        <img className="auth__photo" src={photos.authCamera} alt="" />
        <div className="auth__body">{children}</div>
      </section>
    </main>
  )
}""",
        "Общая оболочка фреймов авторизации",
    )
    add_listing(
        doc,
        """.auth__card {
  width: min(850px, 100%);
  min-height: 550px;
  display: grid;
  grid-template-columns: 360px 1fr;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: var(--shadow-soft);
}""",
        "Стили карточки авторизации по размерам макета",
    )
    add_listing(
        doc,
        """<div className="account">
  <aside className="sidebar">
    <div className="identity">...</div>
    <nav className="side-nav">
      {items.map((item) => (
        <NavLink key={item.to} to={item.to}>
          <MenuIcon name={item.icon} active={isActive} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  </aside>
  <div className="account-main">{children}</div>
</div>""",
        "Общая оболочка кабинетов клиента и исполнителя",
    )
    add_listing(
        doc,
        """<Route path="/" element={<HomePage />} />
<Route path="/photographers" element={<PhotographersPage />} />
<Route path="/videographers" element={<VideographersPage />} />
<Route path="/shoots" element={<ShootsPage />} />
<Route path="/login" element={<LoginPage />} />
<Route path="/account/photographer" element={<PhotographerProfilePage />} />
<Route path="/account/user" element={<UserProfilePage />} />""",
        "Основные маршруты визуальных экранов",
    )

    add_heading_styled(doc, "6 Реализация фреймов", 1)
    add_text(
        doc,
        "Для каждого готового фрейма ниже приведены краткое описание, снимок макета из Figma "
        "и листинг кода, которым этот фрейм реализован в клиентском приложении.",
    )

    for frame in FRAMES:
        frame_block(
            doc,
            frame["heading"],
            frame["description"],
            frame["image"],
            frame["caption"],
            frame["code"],
            frame["listing"],
            width=frame.get("width", 16.2),
        )

    add_heading_styled(doc, "7 Хранение графических материалов", 1)
    add_text(
        doc,
        "Графические материалы разделены по назначению. Векторные иконки интерфейса хранятся "
        "в каталоге frontend/src/assets и подключаются как модули. Растровые изображения макета "
        "лежат в frontend/src/assets/photos и продублированы в frontend/public/photos, чтобы их можно "
        "было открывать по постоянному адресу вида /photos/имя-файла.png.",
    )
    add_tbl(
        doc,
        ["Каталог", "Содержимое", "Как используется"],
        [
            ["frontend/src/assets/*.svg", "Иконки поиска, стрелок, звёзд, чата и действий", "Импорт в компонент Icon"],
            ["frontend/src/assets/categories", "Иконки направлений съёмки", "Блок направлений на главной странице"],
            ["frontend/src/assets/personal menu", "Иконки бокового меню в двух цветах", "Пункты кабинета в обычном и активном состоянии"],
            ["frontend/src/assets/photos", "Фотографии, аватар, камера входа, иллюстрация чата", "Импорт через модуль photos.ts"],
            ["frontend/public/photos", "Те же PNG-файлы для публичных адресов", "Ссылки /photos/... в демонстрационных данных"],
        ],
        [5.2, 6.2, 4.8],
        "Каталоги хранения графических материалов",
    )
    add_image(doc, "figma/graphics-photos.png", "Растровые материалы каталога public/photos", width_cm=13.5)
    add_listing(
        doc,
        """frontend/src/assets/
  search.svg, user_icon.svg, empty_star.svg, filed_star.svg
  categories/          иконки направлений
  personal menu/       иконки кабинета
  photos/              PNG макета
frontend/public/photos/
  auth-camera.png, avatar.png, chat-empty.png
  photo-4166.png ... photo-4173.png
  wedding-1.png ... wedding-4.png""",
        "Структура каталогов графических материалов",
    )
    add_text(
        doc,
        "Иконки подключаются централизованно. Компонент Icon получает имя иконки и, если для него "
        "есть файл SVG, выводит изображение с исходными шириной и высотой. Иконки меню кабинета "
        "хранятся парами: синий вариант для обычного пункта и белый — для активного.",
    )
    add_listing(
        doc,
        """const assetIcons: Partial<Record<IconName, AssetIcon>> = {
  search: { src: searchIcon, width: 20, height: 20 },
  'user-circle': { src: userIcon, width: 40, height: 40 },
  wedding: { src: weddings, width: 30, height: 30 },
  duration: { src: durationIcon, width: 30, height: 30 },
}

export function Icon({ name }: IconProps) {
  const asset = assetIcons[name]
  if (asset) {
    return <img className="icon" src={asset.src} width={asset.width} height={asset.height} alt="" />
  }
  ...
}""",
        "Подключение SVG-иконок через компонент Icon",
    )
    add_listing(
        doc,
        """const menuIcons = {
  profile: { idle: profileBlue, active: profileWhite },
  portfolio: { idle: portfolioBlue, active: portfolioWhite },
  bookings: { idle: bookingsBlue, active: bookingsWhite },
}

function MenuIcon({ name, active }: { name: MenuIconName; active: boolean }) {
  const icon = menuIcons[name]
  return <img src={active ? icon.active : icon.idle} width={30} height={30} alt="" />
}""",
        "Хранение и выбор иконок бокового меню",
    )
    add_text(
        doc,
        "Растровые изображения макета собраны в объекте photos. Фотография камеры используется "
        "на экранах авторизации, аватар — как запасное изображение профиля, иллюстрация chat-empty — "
        "в пустом состоянии чата. Остальные снимки разложены по наборам для карточек, портфолио и свадебной галереи.",
    )
    add_listing(
        doc,
        """export const photos = {
  authCamera,
  avatar,
  chatEmpty,
  card: [photo4166, photo4173, photo4169, photo4170],
  pinned: [photo4166, photo4173],
  portfolio: [photo4167, photo4168, photo4169, photo4170, photo4171, photo4172],
  wedding: [wedding1, wedding2, wedding3, wedding4],
}""",
        "Группировка растровых материалов интерфейса",
    )
    add_text(
        doc,
        "Пользовательские изображения не кладутся отдельными файлами в репозиторий. Аватар, работы "
        "портфолио и фотографии съёмки читаются из выбранного файла, уменьшаются на canvas и сохраняются "
        "как строка Data URL. В базе данных хранится именно эта строка или публичный адрес изображения.",
    )
    add_listing(
        doc,
        """export async function imageFromFile(file: File, max = 1200) {
  const source = await readFile(file)
  const image = await loadImage(source)
  const scale = Math.min(1, max / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.85)
}""",
        "Подготовка загруженного изображения к сохранению",
    )
    add_tbl(
        doc,
        ["Данные", "Поле хранения", "Что записывается"],
        [
            ["Аватар пользователя", "User.profile.avatarUrl", "Адрес /photos/avatar.png или Data URL"],
            ["Галерея съёмки", "Service.photos[].url", "Адрес файла или Data URL, порядок sortOrder"],
            ["Работа портфолио", "PortfolioItem.url", "Адрес файла или Data URL загруженного снимка"],
            ["Материалы заказа", "Order.delivery", "Имя ZIP-файла и ссылка на диск"],
        ],
        [4.4, 5.2, 6.6],
        "Хранение адресов изображений в данных приложения",
    )
    add_listing(
        doc,
        """photos: [
  {
    url: { type: String, required: true, trim: true },
    sortOrder: { type: Number, default: 0 },
  },
]""",
        "Поле галереи в модели услуги",
    )
    add_listing(
        doc,
        """const localPhotos = {
  avatar: '/photos/avatar.png',
  card: ['/photos/photo-4166.png', '/photos/photo-4173.png'],
  wedding: ['/photos/wedding-1.png', '/photos/wedding-2.png'],
}""",
        "Публичные адреса демонстрационных фотографий",
    )
    add_text(
        doc,
        "Такое разделение позволяет держать материалы макета в репозитории, отдавать их клиенту "
        "как статические файлы и одновременно сохранять изображения, которые пользователь загружает "
        "уже во время работы с кабинетом.",
    )

    add_heading_styled(doc, "8 Вывод", 1)
    add_text(
        doc,
        "В ходе лабораторной работы реализован визуал веб-приложения для поиска фотографов и видеографов "
        "и бронирования съёмок. Все готовые фреймы макета перенесены в клиентский интерфейс: экраны "
        "авторизации, главная страница, каталоги, публичные страницы, бронирование и кабинеты двух ролей.",
    )
    add_text(
        doc,
        "Повторяющиеся части макета собраны в общие компоненты шапки, карточек, оболочки авторизации "
        "и кабинета. Цвета и шрифт взяты из макета и закреплены в CSS-переменных. Графические материалы "
        "хранятся в каталогах assets и public, а загружаемые пользователем изображения сохраняются "
        "как адреса или строки Data URL.",
    )
    add_text(
        doc,
        "Поставленное задание выполнено: интерфейс приложения соответствует готовым фреймам Figma, "
        "экраны связаны маршрутами, а графические материалы разложены по каталогам и подключены к компонентам.",
    )

    doc.save(OUT)
    print(f"saved {OUT} ({OUT.stat().st_size} bytes)")
    print(f"figures={C.figure} listings={C.listing} tables={C.table}")


if __name__ == "__main__":
    build()
