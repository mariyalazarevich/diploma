#!/usr/bin/env python3
"""Generate the InIS lab 2 report as a DOCX file."""

from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path("/Users/marialazarevic/диплом/diplom")
ASSETS = ROOT / ".report-assets"
OUT = ROOT / "инис лаба отчет 2.docx"

NAVY = RGBColor(0x1F, 0x3A, 0x5F)
CODE_BG = "F4F6F8"
HEADER_BG = "1F3A5F"
ROW_ALT = "F7F9FB"


def set_run_font(run, name="Times New Roman", size=14, bold=False, italic=False, color=None):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), name)
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = color


def shade_cell(cell, hex_color):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), hex_color)
    shd.set(qn("w:val"), "clear")
    tcPr.append(shd)


def set_cell_border(cell):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcBorders = OxmlElement("w:tcBorders")
    for edge in ("top", "left", "bottom", "right"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), "C5CED6")
        tcBorders.append(el)
    tcPr.append(tcBorders)


def prevent_row_split(row):
    tr = row._tr
    trPr = tr.get_or_add_trPr()
    cant = OxmlElement("w:cantSplit")
    trPr.append(cant)


def set_paragraph_spacing(p, before=0, after=8, line=1.15, align="justify"):
    pf = p.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing = line
    if align == "justify":
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    elif align == "center":
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    elif align == "right":
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    elif align == "left":
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT


def add_text(doc, text, *, size=14, bold=False, italic=False, align="left", before=0, after=8, first_line=True):
    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=before, after=after, align=align)
    if first_line and align == "justify":
        p.paragraph_format.first_line_indent = Cm(1.25)
    run = p.add_run(text)
    set_run_font(run, size=size, bold=bold, italic=italic)
    return p


def add_heading_styled(doc, text, level=1):
    p = doc.add_paragraph()
    if level == 1:
        set_paragraph_spacing(p, before=16, after=8, align="left")
        run = p.add_run(text)
        set_run_font(run, size=16, bold=True, color=NAVY)
    else:
        set_paragraph_spacing(p, before=12, after=6, align="left")
        run = p.add_run(text)
        set_run_font(run, size=14, bold=True, color=NAVY)
    return p


def add_caption(doc, text):
    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=2, after=10, align="center")
    run = p.add_run(text)
    set_run_font(run, size=12, italic=True)
    return p


def add_bullet(doc, text, *, level=0):
    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=0, after=3, align="left")
    p.paragraph_format.left_indent = Cm(1.25 + level * 0.6)
    p.paragraph_format.first_line_indent = Cm(-0.4)
    run = p.add_run("–  " + text)
    set_run_font(run, size=14)
    return p


def wrap_code_line(line, width=86):
    if len(line) <= width:
        return [line]
    chunks = []
    current = line
    breaks = " /?&=,(){}[]<>.:;|"
    while len(current) > width:
        window = current[:width]
        cut = window.rfind(" ")
        if cut < width // 2:
            cut = max(window.rfind(ch) for ch in breaks)
            if cut < width // 2:
                cut = width
            else:
                cut += 1
        chunks.append(current[:cut].rstrip())
        current = current[cut:].lstrip()
        if current:
            current = "    " + current
    if current:
        chunks.append(current)
    return chunks


def add_code(doc, code, caption=None):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_widths(table, [17.0])
    cell = table.cell(0, 0)
    shade_cell(cell, CODE_BG)
    set_cell_border(cell)
    cell.text = ""
    lines = []
    for raw in code.strip("\n").split("\n"):
        lines.extend(wrap_code_line(raw) if raw else [""])
    for i, line in enumerate(lines):
        p = cell.paragraphs[0] if i == 0 else cell.add_paragraph()
        set_paragraph_spacing(p, before=0, after=0, line=1.0, align="left")
        run = p.add_run(line if line else " ")
        set_run_font(run, name="Consolas", size=9)
    if caption:
        add_caption(doc, caption)
    else:
        spacer = doc.add_paragraph()
        set_paragraph_spacing(spacer, before=0, after=6, align="left")
    return table


def add_image(doc, filename, caption, width_cm=16.2):
    path = ASSETS / filename
    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=8, after=2, align="center")
    run = p.add_run()
    run.add_picture(str(path), width=Cm(width_cm))
    add_caption(doc, caption)


def set_table_widths(table, widths):
    table.autofit = False
    table.allow_autofit = False
    tbl = table._tbl
    tblPr = tbl.tblPr
    total = sum(int(Cm(width).twips) for width in widths)

    tblW = tblPr.find(qn("w:tblW"))
    if tblW is None:
        tblW = OxmlElement("w:tblW")
        tblPr.append(tblW)
    tblW.set(qn("w:w"), str(total))
    tblW.set(qn("w:type"), "dxa")

    layout = tblPr.find(qn("w:tblLayout"))
    if layout is None:
        layout = OxmlElement("w:tblLayout")
        tblPr.append(layout)
    layout.set(qn("w:type"), "fixed")

    grid = tbl.find(qn("w:tblGrid"))
    if grid is None:
        grid = OxmlElement("w:tblGrid")
        tblPr.addnext(grid)
    for child in list(grid):
        grid.remove(child)
    for width in widths:
        grid_col = OxmlElement("w:gridCol")
        grid_col.set(qn("w:w"), str(int(Cm(width).twips)))
        grid.append(grid_col)

    for row in table.rows:
        for idx, width in enumerate(widths):
            cell = row.cells[idx]
            cell.width = Cm(width)
            tc = cell._tc
            tcPr = tc.get_or_add_tcPr()
            tcW = tcPr.find(qn("w:tcW"))
            if tcW is None:
                tcW = OxmlElement("w:tcW")
                tcPr.append(tcW)
            tcW.set(qn("w:w"), str(int(Cm(width).twips)))
            tcW.set(qn("w:type"), "dxa")


def add_table(doc, headers, rows, widths):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    for i, header in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = ""
        p = cell.paragraphs[0]
        set_paragraph_spacing(p, before=2, after=2, align="center")
        run = p.add_run(header)
        set_run_font(run, size=11, bold=True, color=RGBColor(0xFF, 0xFF, 0xFF))
        shade_cell(cell, HEADER_BG)
        set_cell_border(cell)
    prevent_row_split(table.rows[0])
    for r_idx, row in enumerate(rows):
        for c_idx, value in enumerate(row):
            cell = table.rows[r_idx + 1].cells[c_idx]
            cell.text = ""
            p = cell.paragraphs[0]
            set_paragraph_spacing(p, before=2, after=2, align="left")
            parts = str(value).split("\n")
            run = p.add_run(parts[0])
            set_run_font(run, size=11)
            for extra in parts[1:]:
                extra_p = cell.add_paragraph()
                set_paragraph_spacing(extra_p, before=0, after=2, align="left")
                extra_run = extra_p.add_run(extra)
                set_run_font(extra_run, size=11)
            if r_idx % 2 == 1:
                shade_cell(cell, ROW_ALT)
            set_cell_border(cell)
        prevent_row_split(table.rows[r_idx + 1])
    set_table_widths(table, widths)
    spacer = doc.add_paragraph()
    set_paragraph_spacing(spacer, before=0, after=8, align="left")
    return table


def add_page_number(paragraph):
    run1 = paragraph.add_run("Страница ")
    set_run_font(run1, size=11)
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run2 = paragraph.add_run()
    run2._r.append(fld_begin)
    run2._r.append(instr)
    run2._r.append(fld_end)
    set_run_font(run2, size=11)


def configure_document(doc):
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(1.5)
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.different_first_page_header_footer = True

    footer = section.footer
    footer.is_linked_to_previous = False
    p = footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_page_number(p)

    style = doc.styles["Normal"]
    style.font.name = "Times New Roman"
    style.font.size = Pt(14)
    style._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")


def title_page(doc):
    lines = [
        ("Министерство образования Республики Беларусь", False),
        ("Учреждение образования", False),
        ("«Белорусский государственный университет", False),
        ("информатики и радиоэлектроники»", False),
        ("", False),
        ("Факультет компьютерного проектирования", False),
        ("Кафедра инженерной психологии и эргономики", False),
        ("", False),
        ("Дисциплина: Интерфейсы информационных систем", False),
    ]
    for text, bold in lines:
        p = doc.add_paragraph()
        set_paragraph_spacing(p, before=0, after=0, align="center")
        if text:
            run = p.add_run(text)
            set_run_font(run, size=14, bold=bold)

    for _ in range(4):
        p = doc.add_paragraph()
        set_paragraph_spacing(p, before=0, after=0, align="center")

    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=0, after=6, align="center")
    run = p.add_run("ОТЧЁТ")
    set_run_font(run, size=18, bold=True)

    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=0, after=6, align="center")
    run = p.add_run("по лабораторной работе №2")
    set_run_font(run, size=16, bold=True)

    p = doc.add_paragraph()
    set_paragraph_spacing(p, before=6, after=6, align="center")
    run = p.add_run("«Полная реализация функционала веб-приложения")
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


def build():
    doc = Document()
    configure_document(doc)
    title_page(doc)

    add_heading_styled(doc, "1 Цель работы", 1)
    add_text(
        doc,
        "Целью лабораторной работы является полная реализация функционала веб-приложения "
        "дипломного проекта: клиентского интерфейса, серверного API и базы данных. "
        "Приложение предназначено для поиска фотографов и видеографов, просмотра съёмок, "
        "бронирования свободных окон, ведения переписки, избранного, отзывов и личных кабинетов "
        "заказчика и исполнителя.",
    )

    add_heading_styled(doc, "2 Задание", 1)
    add_text(
        doc,
        "Реализовать работоспособное веб-приложение, в котором пользовательский интерфейс "
        "связан с сервером и базой данных. В ходе работы необходимо:",
    )
    add_bullet(doc, "реализовать регистрацию, вход, обновление сессии и восстановление пароля;")
    add_bullet(doc, "реализовать каталог специалистов и съёмок с поиском, фильтрами и сортировкой;")
    add_bullet(doc, "реализовать публичные страницы исполнителя и съёмки;")
    add_bullet(doc, "реализовать бронирование по свободным окнам и жизненный цикл заказа;")
    add_bullet(doc, "реализовать избранное, чат, отзывы, портфолио, календарь и настройки аккаунта;")
    add_bullet(doc, "разделить права клиента, фотографа и видеографа;")
    add_bullet(doc, "описать структуру сервера, структуру базы данных и операции с каждой моделью.")

    add_heading_styled(doc, "3 Средства реализации", 1)
    add_text(
        doc,
        "Клиентская часть написана на React, TypeScript и Vite. Маршрутизация выполняется "
        "через React Router, состояние сессии и избранного хранится в Redux Toolkit. "
        "Серверная часть построена на Node.js и Express. Данные хранятся в MongoDB, "
        "доступ к коллекциям выполняется через Mongoose. Пароли хешируются bcrypt, "
        "сессия строится на паре JWT-токенов. Письмо с кодом восстановления пароля "
        "отправляется через Nodemailer.",
    )
    add_table(
        doc,
        ["Слой", "Технологии", "Назначение"],
        [
            ["Клиент", "React, TypeScript, Vite, Redux Toolkit", "Интерфейс, маршруты, состояние сессии"],
            ["Сервер", "Node.js, Express, JWT, bcrypt", "REST API, проверка прав, бизнес-правила"],
            ["База данных", "MongoDB, Mongoose", "Хранение пользователей, услуг, заказов и связанных сущностей"],
            ["Почта", "Nodemailer", "Отправка кода восстановления пароля"],
        ],
        [3.2, 6.5, 6.5],
    )
    add_caption(doc, "Таблица 1 – Средства реализации проекта")

    add_heading_styled(doc, "4 Общая схема работы приложения", 1)
    add_text(
        doc,
        "Клиент обращается к API по относительным путям. В режиме разработки Vite проксирует "
        "запросы на сервер http://localhost:3000. Публичные страницы каталога читают данные "
        "без токена. Действия в кабинете выполняются через функцию authedApi: она подставляет "
        "access-токен и при ответе 401 обновляет сессию по refresh-токену.",
    )
    add_code(
        doc,
        """export async function authedApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = accessToken()
  try {
    return await api<T>(path, init, token)
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error
    const nextToken = await refreshAccessToken()
    return api<T>(path, init, nextToken)
  }
}""",
        "Листинг 1 – Авторизованный запрос клиента с обновлением токена",
    )
    add_text(
        doc,
        "Маршруты интерфейса разделены на публичные страницы, страницы авторизации "
        "и два кабинета. Неизвестный адрес перенаправляется на главную страницу.",
    )
    add_code(
        doc,
        """<Route path="/" element={<HomePage />} />
<Route path="/photographers" element={<PhotographersPage />} />
<Route path="/photographers/:id" element={<PhotographerPublicPage />} />
<Route path="/videographers" element={<VideographersPage />} />
<Route path="/shoots" element={<ShootsPage />} />
<Route path="/shoots/:id" element={<ShootPublicPage />} />
<Route path="/booking" element={<BookingPage />} />
<Route path="/account/user/bookings" element={<UserBookingsPage />} />
<Route path="/account/photographer/calendar" element={<PhotographerCalendarPage />} />""",
        "Листинг 2 – Основные маршруты клиентского приложения",
    )

    add_heading_styled(doc, "5 Реализация основных функций", 1)
    add_text(
        doc,
        "Ниже разобраны основные пользовательские функции. Для каждой функции приведены "
        "экран работающего приложения и фрагмент кода, который эту функцию реализует.",
    )

    # 5.1
    add_heading_styled(doc, "5.1 Главная страница и поиск", 2)
    add_text(
        doc,
        "Главная страница загружает список специалистов и активных съёмок. Пользователь "
        "может ввести запрос, перейти в каталог по направлению съёмки и открыть карточки "
        "популярных специалистов. Поиск с главной страницы открывает подходящий раздел каталога.",
    )
    add_image(doc, "01-home.png", "Рисунок 1 – Главная страница приложения")
    add_code(
        doc,
        """const [usersBody, servicesBody] = await Promise.all([
  api<{ users: CatalogUser[] }>('/users'),
  api<{ services: CatalogService[] }>('/services'),
])
setPhotographers(usersBody.users)
setServices(servicesBody.services)

async function find(event: FormEvent) {
  event.preventDefault()
  if (!search.trim() || pending) return
  setPending(true)
  try {
    await openCatalogSearch(search, navigate)
  } finally {
    setPending(false)
  }
}""",
        "Листинг 3 – Загрузка каталога и поиск с главной страницы",
    )

    # 5.2
    add_heading_styled(doc, "5.2 Каталог фотографов, видеографов и съёмок", 2)
    add_text(
        doc,
        "Каталог фотографов запрашивает пользователей с ролью photographer и связанные услуги. "
        "Каталог видеографов работает так же, но с ролью videographer. Каталог съёмок показывает "
        "активные услуги. На всех трёх страницах доступны поиск, фильтры по локации, стилю, "
        "бюджету и опыту, а также сортировка.",
    )
    add_image(doc, "02-photographers.png", "Рисунок 2 – Каталог фотографов с фильтрами")
    add_image(doc, "22-videographers.png", "Рисунок 3 – Каталог видеографов")
    add_image(doc, "04-shoots.png", "Рисунок 4 – Каталог съёмок")
    add_code(
        doc,
        """const [usersBody, servicesBody] = await Promise.all([
  api<{ users: CatalogUser[] }>(`/users?role=${role}`),
  api<{ services: CatalogService[] }>('/services'),
])
const ids = new Set(usersBody.users.map((user) => user.id))
setUsers(usersBody.users)
setServices(servicesBody.services.filter((service) => ids.has(service.providerId)))""",
        "Листинг 4 – Загрузка каталога специалистов выбранной роли",
    )
    add_code(
        doc,
        """export function filterSpecialists(users: CatalogUser[], services: CatalogService[], query: CatalogQuery) {
  const grouped = groupByProvider(services)
  const ranked: Ranked<CatalogUser>[] = []

  for (const user of users) {
    const own = grouped.get(user.id) ?? []
    const found = matchScore(specialistFields(user), query.q)
    if (!found.ok) continue
    if (!passAny([user.profile.city], query.cities)) continue
    if (!passAny(user.profile.categories, query.styles)) continue
    if (query.budgets.length > 0) {
      const priced = own.some((service) => {
        const amount = amountUsd(service.price)
        return amount != null && inBudget(amount, query.budgets)
      })
      if (!priced) continue
    }
    if (!passExperience(user.profile.reviewCount, query.experience)) continue
    ranked.push({ item: user, score: found.score, rating: user.profile.ratingAvg,
      reviews: user.profile.reviewCount, price: lowestPrice(own),
      name: user.profile.displayName || user.login })
  }

  ranked.sort(compareRanked(query.sort))
  return ranked.map((entry) => entry.item)
}""",
        "Листинг 5 – Фильтрация и сортировка специалистов",
    )

    # 5.3
    add_heading_styled(doc, "5.3 Публичная страница исполнителя", 2)
    add_text(
        doc,
        "Страница исполнителя собирает профиль, услуги, отзывы и портфолио. "
        "На странице видны рейтинг, категории, описание, важная информация и список съёмок. "
        "Кнопка «Связаться» открывает диалог с исполнителем.",
    )
    add_image(doc, "03-photographer.png", "Рисунок 5 – Публичная страница фотографа")
    add_code(
        doc,
        """api<{ user: CatalogUser }>(`/users/${id}`),
api<{ services: CatalogService[] }>(
  `/services?providerId=${encodeURIComponent(id)}`,
),
api<{ reviews: Review[] }>(
  `/reviews?providerId=${encodeURIComponent(id)}`,
),
api<{ portfolioItems: PortfolioItem[] }>(
  `/portfolio-items?ownerId=${encodeURIComponent(id)}`,
)""",
        "Листинг 6 – Загрузка данных публичной страницы исполнителя",
    )
    add_code(
        doc,
        """const body = await authedApi<{ conversation: Conversation }>('/conversations', {
  method: 'POST',
  body: JSON.stringify({ participantId }),
})
navigate(`${messagesPath(user.role)}?id=${body.conversation.id}`)""",
        "Листинг 7 – Открытие диалога по кнопке «Связаться»",
    )

    # 5.4
    add_heading_styled(doc, "5.4 Публичная страница съёмки", 2)
    add_text(
        doc,
        "Страница съёмки показывает название, цену, описание, галерею, автора, блок важной "
        "информации и отзывы по этой услуге. С этой страницы можно открыть календарь бронирования.",
    )
    add_image(doc, "07-shoot.png", "Рисунок 6 – Публичная страница съёмки")
    add_code(
        doc,
        """api<{ service: CatalogService }>(`/services/${id}`),
api<{ reviews: Review[] }>(`/reviews?serviceId=${encodeURIComponent(id)}`)
  .catch(() => ({ reviews: [] }))""",
        "Листинг 8 – Загрузка карточки съёмки и отзывов",
    )

    # 5.5
    add_heading_styled(doc, "5.5 Регистрация, вход и восстановление пароля", 2)
    add_text(
        doc,
        "Регистрация создаёт пользователя с выбранной ролью: клиент, фотограф или видеограф. "
        "Вход возвращает профиль и пару токенов. Access-токен живёт 15 минут, refresh-токен — 7 дней. "
        "Восстановление пароля состоит из трёх шагов: запрос кода на почту, проверка шестизначного "
        "кода и установка нового пароля.",
    )
    add_image(doc, "06-register.png", "Рисунок 7 – Форма регистрации")
    add_image(doc, "05-login.png", "Рисунок 8 – Форма входа")
    add_image(doc, "21-forgot.png", "Рисунок 9 – Восстановление доступа к аккаунту")
    add_code(
        doc,
        """router.post('/register', async (req, res) => {
  const user = await createUser(req.body);
  res.status(201).json({ user });
});

router.post('/login', async (req, res) => {
  res.json(await authorize(req.body));
});

router.post('/refresh', async (req, res) => {
  res.json(await refreshTokens(req.body.refreshToken));
});

router.post('/forgot', async (req, res) => {
  res.json(await sendPasswordResetCode(req.body.email));
});""",
        "Листинг 9 – Маршруты регистрации, входа и восстановления пароля",
    )
    add_code(
        doc,
        """async function authorize({ login, password }) {
  const user = await User.findOne({ login: login.trim() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AuthError('Неверный логин или пароль', 401);
  }
  const tokens = await issueTokens(user);
  return { user: user.toPublic(), ...tokens };
}""",
        "Листинг 10 – Проверка логина и пароля при входе",
    )
    add_code(
        doc,
        """const session = await api<Session>('/auth/login', { method: 'POST', body: JSON.stringify(body) })
saveTokens(session.accessToken, session.refreshToken)
return session""",
        "Листинг 11 – Сохранение токенов после успешного входа",
    )

    # 5.6
    add_heading_styled(doc, "5.6 Бронирование съёмки", 2)
    add_text(
        doc,
        "Страница бронирования загружает услугу и её окна доступности. Календарь отмечает дни "
        "как свободные, частично свободные или занятые. Авторизованный клиент выбирает время, "
        "указывает место съёмки и отправляет заявку. После создания заказа выбранное окно "
        "переходит в статус booked.",
    )
    add_image(doc, "08-booking-form.png", "Рисунок 10 – Календарь и форма бронирования")
    add_code(
        doc,
        """const [serviceBody, slotsBody] = await Promise.all([
  api<{ service: CatalogService }>(`/services/${serviceId}`),
  api<{ availabilitySlots: AvailabilitySlot[] }>(
    `/availability-slots?serviceId=${encodeURIComponent(serviceId)}`,
  ),
])

await authedApi<{ order: Order }>('/orders', {
  method: 'POST',
  body: JSON.stringify({
    serviceId,
    slotId: slot.id,
    startsAt: slot.startsAt,
    endsAt: slot.endsAt,
    location: location.trim(),
    note: note.trim(),
  }),
})""",
        "Листинг 12 – Загрузка окон и создание заявки на съёмку",
    )
    add_code(
        doc,
        """if (body.slotId) {
  slot = await AvailabilitySlot.findById(body.slotId);
  if (!slot || !sameId(slot.serviceId, service.id) || slot.status !== 'open') {
    throw new AuthError('Это окно уже занято', 400);
  }
}
const order = new Order({
  clientId: client.id,
  providerId: provider.id,
  serviceId: service.id,
  status: 'pending',
  startsAt,
  endsAt,
  location: assertText(body.location, 'Укажите место'),
  price: { amount: service.price.amount, currency: service.price.currency },
});
await save(order);
if (slot) {
  slot.status = 'booked';
  slot.orderId = order.id;
  await save(slot);
}""",
        "Листинг 13 – Создание заказа и занятие свободного окна",
    )

    # 5.7
    add_heading_styled(doc, "5.7 Кабинет клиента: профиль, бронирования, избранное", 2)
    add_text(
        doc,
        "В кабинете клиента доступны профиль, список заказов, избранное, сообщения, отзывы "
        "и настройки. Клиент видит статусы своих заявок и может отменить ожидающий или "
        "подтверждённый заказ. Избранное хранит специалистов и съёмки.",
    )
    add_image(doc, "10-user-profile.png", "Рисунок 11 – Профиль клиента")
    add_image(doc, "09-user-bookings.png", "Рисунок 12 – Бронирования клиента")
    add_image(doc, "11-favorites.png", "Рисунок 13 – Избранные специалисты и съёмки")
    add_code(
        doc,
        """const query = role === 'photographer' ? 'as=provider' : 'as=client'
const body = await authedApi<{ orders: Order[] }>(`/orders?${query}`)

const body = await authedApi<{ order: Order }>(`/orders/${id}`, {
  method: 'PATCH',
  body: JSON.stringify({ status: next }),
})""",
        "Листинг 14 – Загрузка заказов кабинета и смена статуса",
    )
    add_code(
        doc,
        """const data = await api<{ favorite: Favorite }>(
  '/favorites',
  { method: 'POST', body: JSON.stringify(target) },
  accessToken(getState),
)

await api(`/favorites/${favorite.id}`, { method: 'DELETE' }, accessToken(getState))""",
        "Листинг 15 – Добавление и удаление записи избранного",
    )

    # 5.8
    add_heading_styled(doc, "5.8 Сообщения", 2)
    add_text(
        doc,
        "Чат показывает список диалогов и переписку с выбранным собеседником. "
        "Если между сторонами есть заказ, в шапке диалога отображается связанная съёмка. "
        "При открытии диалога непрочитанные сообщения отмечаются как прочитанные.",
    )
    add_image(doc, "12-chat.png", "Рисунок 14 – Переписка клиента с фотографом")
    add_code(
        doc,
        """const [chatBody, orderBody] = await Promise.all([
  authedApi<{ conversations: Conversation[] }>('/conversations'),
  authedApi<{ orders: Order[] }>(role === 'photographer' ? '/orders?as=provider' : '/orders?as=client'),
])

const body = await authedApi<{ message: ChatMessage }>('/messages', {
  method: 'POST',
  body: JSON.stringify({ conversationId: selectedId, text }),
})""",
        "Листинг 16 – Загрузка диалогов и отправка сообщения",
    )
    add_code(
        doc,
        """const pairKey = [String(actorId), String(otherId)].sort().join(':');
const existing = await Conversation.findOne({ pairKey });
if (existing) return { conversation: present(existing), created: false };

conversation.unread.set(recipientId, unread + 1);
conversation.lastMessageText = text;
conversation.lastMessageAt = message.createdAt;""",
        "Листинг 17 – Поиск существующего диалога и обновление последнего сообщения",
    )

    # 5.9
    add_heading_styled(doc, "5.9 Отзывы", 2)
    add_text(
        doc,
        "Клиент может оставить отзыв только по завершённому заказу и только один раз. "
        "После создания, изменения или удаления отзыва сервер пересчитывает средний рейтинг "
        "и число отзывов исполнителя. Исполнитель видит отзывы о своих съёмках в кабинете.",
    )
    add_image(doc, "13-reviews.png", "Рисунок 15 – Отзывы, оставленные клиентом")
    add_image(doc, "20-photographer-reviews.png", "Рисунок 16 – Отзывы в кабинете фотографа")
    add_code(
        doc,
        """if (!sameId(order.clientId, actorId)) throw new AuthError('Отзыв оставляет заказчик', 403);
if (order.status !== 'done') throw new AuthError('Отзыв можно оставить после завершения заказа', 400);
if (order.reviewId) throw new AuthError('Отзыв по этому заказу уже есть', 409);

await save(review, 'Отзыв по этому заказу уже есть');
order.reviewId = review.id;
await save(order);
await refreshRating(order.providerId);""",
        "Листинг 18 – Создание отзыва и пересчёт рейтинга исполнителя",
    )

    # 5.10
    add_heading_styled(doc, "5.10 Кабинет исполнителя: профиль, портфолио и съёмки", 2)
    add_text(
        doc,
        "Фотограф и видеограф редактируют публичный профиль, загружают работы в портфолио "
        "и управляют своими съёмками. Съёмку можно создать, изменить, скрыть из каталога "
        "и открыть для неё окна бронирования.",
    )
    add_image(doc, "15-photographer-profile.png", "Рисунок 17 – Профиль фотографа в кабинете")
    add_image(doc, "16-portfolio.png", "Рисунок 18 – Портфолио исполнителя")
    add_image(doc, "17-photographer-shoots.png", "Рисунок 19 – Управление съёмками исполнителя")
    add_code(
        doc,
        """const url = await imageFromFile(file)
const body = await authedApi<{ portfolioItem: PortfolioItem }>('/portfolio-items', {
  method: 'POST',
  body: JSON.stringify({ url, kind: 'photo', pinned: false, sortOrder: tiles.length }),
})""",
        "Листинг 19 – Добавление работы в портфолио",
    )
    add_code(
        doc,
        """if (id) {
  await authedApi(`/services/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
} else {
  await authedApi('/services', { method: 'POST', body: JSON.stringify(payload) })
}""",
        "Листинг 20 – Создание и редактирование съёмки",
    )

    # 5.11
    add_heading_styled(doc, "5.11 Календарь и обработка заказов исполнителем", 2)
    add_text(
        doc,
        "Календарь исполнителя объединяет личные события, заказы и свободные окна. "
        "Исполнитель может добавить событие, открыть интервал для съёмки, подтвердить "
        "или отклонить заявку, завершить заказ и прикрепить готовые материалы.",
    )
    add_image(doc, "18-calendar.png", "Рисунок 20 – Календарь фотографа")
    add_image(doc, "19-photographer-bookings.png", "Рисунок 21 – Заявки в кабинете фотографа")
    add_code(
        doc,
        """await authedApi('/calendar-events', { method: 'POST', body: JSON.stringify(payload) })

await authedApi('/availability-slots', {
  method: 'POST',
  body: JSON.stringify({
    serviceId,
    startsAt: atTime(selected, slotStart).toISOString(),
    endsAt: atTime(selected, slotEnd).toISOString(),
  }),
})""",
        "Листинг 21 – Создание события календаря и свободного окна",
    )
    add_code(
        doc,
        """const TRANSITIONS = {
  client: {
    pending: ['cancelled'],
    confirmed: ['cancelled'],
  },
  provider: {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['done', 'cancelled'],
  },
};""",
        "Листинг 22 – Допустимые переходы статусов заказа",
    )

    # 5.12
    add_heading_styled(doc, "5.12 Настройки аккаунта", 2)
    add_text(
        doc,
        "В настройках пользователь меняет логин, почту, телефон и пароль. "
        "Пустое поле пароля означает, что пароль не обновляется. Кнопка выхода очищает токены сессии.",
    )
    add_image(doc, "14-settings.png", "Рисунок 22 – Настройки аккаунта")
    add_code(
        doc,
        """await dispatch(updateUser({
  id: user.id,
  login: login.trim(),
  email: email.trim(),
  password: password || undefined,
  profile: { phone: phone.trim() },
}))""",
        "Листинг 23 – Сохранение настроек аккаунта",
    )

    add_heading_styled(doc, "6 Структура сервера", 1)
    add_text(
        doc,
        "Сервер запускается из файла backend/src/index.js. После подключения к MongoDB "
        "приложение принимает JSON-запросы и передаёт их в маршрутизаторы. Каждый маршрутизатор "
        "проверяет токен там, где это требуется, и вызывает сервисный слой. Сервисный слой "
        "проверяет права, валидирует данные и выполняет операции с моделями. Общие проверки "
        "идентификаторов, дат и сохранения документов вынесены в модуль documents.js.",
    )
    add_code(
        doc,
        """backend/
  src/
    index.js                 точка входа, CORS, JSON, маршруты, обработчик ошибок
    db.js                    подключение к MongoDB
    models/                  схемы Mongoose
    routes/                  HTTP-маршруты
    services/                бизнес-логика и операции с моделями
    scripts/seed.js          демонстрационные данные
  .env                       строка подключения, секреты JWT, SMTP""",
        "Листинг 24 – Структура каталога сервера",
    )
    add_code(
        doc,
        """app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/services', serviceRoutes);
app.use('/portfolio-items', portfolioItemRoutes);
app.use('/availability-slots', availabilitySlotRoutes);
app.use('/orders', orderRoutes);
app.use('/calendar-events', calendarEventRoutes);
app.use('/conversations', conversationRoutes);
app.use('/messages', messageRoutes);
app.use('/reviews', reviewRoutes);
app.use('/favorites', favoriteRoutes);""",
        "Листинг 25 – Подключение маршрутов сервера",
    )
    add_text(doc, "Сервер предоставляет следующие группы методов API.", first_line=True)
    add_table(
        doc,
        ["Префикс", "Назначение", "Доступ"],
        [
            ["/auth", "Регистрация, вход, refresh, восстановление пароля, текущий пользователь", "Публичный, /me — по токену"],
            ["/users", "Каталог специалистов и управление своим профилем", "Каталог публичный, изменение — владелец"],
            ["/services", "Каталог съёмок и управление услугами исполнителя", "Чтение публичное, запись — исполнитель"],
            ["/portfolio-items", "Работы портфолио", "Чтение публичное, запись — владелец"],
            ["/availability-slots", "Свободные окна съёмки", "Чтение публичное, запись — исполнитель"],
            ["/orders", "Заявки и заказы", "Только участники заказа"],
            ["/calendar-events", "Личные события календаря", "Только исполнитель-владелец"],
            ["/conversations", "Диалоги", "Только участники диалога"],
            ["/messages", "Сообщения диалога", "Только участники диалога"],
            ["/reviews", "Отзывы", "Чтение публичное, запись — автор отзыва"],
            ["/favorites", "Избранное", "Только владелец списка"],
        ],
        [3.6, 7.4, 5.2],
    )
    add_caption(doc, "Таблица 2 – Группы методов серверного API")
    add_text(
        doc,
        "Ошибки обрабатываются централизованно. Если у ошибки задан статус, клиент получает "
        "этот статус и текст сообщения. Внутренние ошибки возвращаются как «Внутренняя ошибка сервера».",
    )
    add_code(
        doc,
        """app.use((error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  const message = status >= 500 && !error.status ? 'Внутренняя ошибка сервера' : error.message;
  res.status(status).json({ message });
});""",
        "Листинг 26 – Централизованный обработчик ошибок сервера",
    )
    add_text(
        doc,
        "Проверка прав строится на access-токене. Функция readAccessToken читает заголовок "
        "Authorization и возвращает идентификатор пользователя. Дальше сервис сравнивает "
        "этот идентификатор с владельцем записи. Для действий исполнителя дополнительно "
        "проверяется роль photographer или videographer.",
    )
    add_code(
        doc,
        """function readAccessToken(header) {
  if (!header || !header.startsWith('Bearer ')) {
    throw new AuthError('Нет access-токена', 401);
  }
  try {
    return jwt.verify(header.slice('Bearer '.length), requireEnv('JWT_ACCESS_SECRET'));
  } catch {
    throw new AuthError('Access-токен недействителен', 401);
  }
}

async function requireProvider(id) {
  const user = await requireUser(id);
  if (!PROVIDER_ROLES.has(user.role)) {
    throw new AuthError('Это доступно только фотографу или видеографу', 403);
  }
  return user;
}""",
        "Листинг 27 – Проверка токена и роли исполнителя",
    )

    add_heading_styled(doc, "7 Структура базы данных", 1)
    add_text(
        doc,
        "База данных DiplomDB содержит десять коллекций. Связи между документами "
        "задаются полями типа ObjectId. Часть данных заказа и отзыва дублируется в самом "
        "документе: имя клиента, имя исполнителя и название съёмки сохраняются на момент "
        "создания записи, чтобы карточка заказа оставалась читаемой.",
    )
    add_table(
        doc,
        ["Коллекция", "Модель", "Назначение"],
        [
            ["users", "User", "Учётные записи, роли, профили и настройки"],
            ["services", "Service", "Съёмки исполнителей"],
            ["portfolio_items", "PortfolioItem", "Работы портфолио"],
            ["availability_slots", "AvailabilitySlot", "Свободные и занятые окна съёмки"],
            ["orders", "Order", "Заявки и заказы"],
            ["calendar_events", "CalendarEvent", "Личные события исполнителя"],
            ["conversations", "Conversation", "Диалоги между двумя пользователями"],
            ["messages", "Message", "Сообщения диалогов"],
            ["reviews", "Review", "Отзывы по завершённым заказам"],
            ["favorites", "Favorite", "Избранные специалисты и съёмки"],
        ],
        [4.2, 4.0, 8.0],
    )
    add_caption(doc, "Таблица 3 – Коллекции базы данных")

    add_heading_styled(doc, "7.1 Связи между коллекциями", 2)
    add_bullet(doc, "User 1—N Service: исполнитель публикует несколько съёмок.")
    add_bullet(doc, "User 1—N PortfolioItem: исполнитель ведёт портфолио.")
    add_bullet(doc, "Service 1—N AvailabilitySlot: у съёмки есть окна доступности.")
    add_bullet(doc, "User 1—N Order как клиент и User 1—N Order как исполнитель.")
    add_bullet(doc, "Order 1—1 Review: по заказу можно оставить один отзыв.")
    add_bullet(doc, "Order 1—1 AvailabilitySlot: занятое окно ссылается на заказ.")
    add_bullet(doc, "User 1—N CalendarEvent: личные записи календаря исполнителя.")
    add_bullet(doc, "Conversation N—N User через пару участников; Conversation 1—N Message.")
    add_bullet(doc, "User 1—N Favorite: избранное указывает на пользователя или услугу.")

    add_heading_styled(doc, "7.2 Модель User", 2)
    add_text(
        doc,
        "Пользователь хранит логин, почту, хеш пароля, роль и вложенные объекты профиля "
        "и настроек. Служебные поля resetCodeHash, resetCodeExpiresAt и refreshTokenHash "
        "по умолчанию не возвращаются в запросах.",
    )
    add_table(
        doc,
        ["Поле", "Тип", "Описание"],
        [
            ["login", "String, unique", "Логин пользователя"],
            ["email", "String, unique", "Почта в нижнем регистре"],
            ["password", "String", "Хеш пароля"],
            ["role", "client | photographer | videographer", "Роль в системе"],
            ["profile.displayName", "String", "Отображаемое имя"],
            ["profile.city, country", "String", "Город и страна"],
            ["profile.categories", "[String]", "Категории съёмок"],
            ["profile.ratingAvg", "Number 0..5", "Средний рейтинг"],
            ["profile.reviewCount", "Number", "Число отзывов"],
            ["settings.theme", "light | dark | system", "Тема интерфейса"],
            ["settings.fontSize", "sm | md | lg", "Размер шрифта"],
        ],
        [4.5, 5.5, 6.2],
    )
    add_caption(doc, "Таблица 4 – Основные поля модели User")

    add_heading_styled(doc, "7.3 Модель Service", 2)
    add_table(
        doc,
        ["Поле", "Тип", "Описание"],
        [
            ["providerId", "ObjectId → User", "Исполнитель"],
            ["title, category", "String", "Название и категория"],
            ["description, details", "String", "Описание и условия"],
            ["duration, departure, city", "String", "Длительность, выезд, город"],
            ["readiness, resultFormat, bookingTerms", "String", "Готовность, формат, бронирование"],
            ["price.amount, currency, label", "Number, String", "Стоимость"],
            ["photos[].url, sortOrder", "String, Number", "Галерея съёмки"],
            ["isActive", "Boolean", "Показ в публичном каталоге"],
        ],
        [5.5, 4.5, 6.2],
    )
    add_caption(doc, "Таблица 5 – Основные поля модели Service")

    add_heading_styled(doc, "7.4 Модель Order", 2)
    add_table(
        doc,
        ["Поле", "Тип", "Описание"],
        [
            ["clientId, providerId, serviceId", "ObjectId", "Участники и услуга"],
            ["client, provider", "{ displayName, avatarUrl }", "Снимок сторон заказа"],
            ["serviceTitle", "String", "Название съёмки на момент заказа"],
            ["status", "pending | confirmed | done | cancelled", "Статус заказа"],
            ["startsAt, endsAt", "Date", "Интервал съёмки"],
            ["location, note", "String", "Место и комментарий"],
            ["price", "{ amount, currency }", "Стоимость на момент заказа"],
            ["delivery", "zip и diskUrl", "Материалы после завершения"],
            ["reviewId", "ObjectId → Review", "Ссылка на отзыв"],
        ],
        [5.5, 5.3, 5.4],
    )
    add_caption(doc, "Таблица 6 – Основные поля модели Order")

    add_heading_styled(doc, "7.5 Остальные модели", 2)
    add_table(
        doc,
        ["Модель", "Ключевые поля", "Ограничения"],
        [
            ["PortfolioItem", "ownerId, url, kind, pinned, sortOrder, caption", "kind: photo или video"],
            ["AvailabilitySlot", "providerId, serviceId, startsAt, endsAt, status, orderId", "status: open или booked"],
            ["CalendarEvent", "providerId, title, startsAt, endsAt, note", "Индекс providerId + startsAt"],
            ["Conversation", "participantIds, pairKey, lastMessageText, unread", "Ровно два участника, pairKey уникален"],
            ["Message", "conversationId, senderId, text, status", "status: sent, delivered, read"],
            ["Review", "authorId, providerId, orderId, rating, text", "Один отзыв на заказ, оценка 1..5"],
            ["Favorite", "userId, targetType, targetId", "Уникальная тройка userId + targetType + targetId"],
        ],
        [3.6, 7.4, 5.2],
    )
    add_caption(doc, "Таблица 7 – Поля и ограничения остальных моделей")

    add_heading_styled(doc, "8 Операции с моделями базы данных", 1)
    add_text(
        doc,
        "Для каждой модели сервер реализует чтение списка, чтение одной записи, создание, "
        "изменение и удаление. Ниже перечислены эти операции и правила доступа.",
    )

    add_heading_styled(doc, "8.1 User", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список каталога", "GET /users", "Любой посетитель", "User.find по ролям photographer и videographer"],
            ["Полный список", "GET /users", "Авторизованный пользователь", "User.find без фильтра роли"],
            ["Одна запись", "GET /users/:id", "Посетитель или владелец", "Поиск по _id, для каталога скрываются личные поля"],
            ["Создание", "POST /users, POST /auth/register", "Гость", "User.create с хешем пароля"],
            ["Изменение", "PATCH /users/:id", "Владелец", "Обновление логина, почты, пароля, профиля и настроек"],
            ["Удаление", "DELETE /users/:id", "Владелец", "User.findByIdAndDelete"],
            ["Вход", "POST /auth/login", "Гость", "Поиск по login, сравнение хеша, запись refreshTokenHash"],
            ["Текущий пользователь", "GET /auth/me", "Владелец токена", "User.findById по полю sub токена"],
        ],
        [3.4, 4.0, 3.6, 5.2],
    )
    add_caption(doc, "Таблица 8 – Операции с моделью User")
    add_code(
        doc,
        """async function listCatalogUsers(query = {}) {
  const filter = { role: { $in: [...CATALOG_ROLES] } };
  if (query.role) filter.role = query.role;
  const users = await User.find(filter).sort({ 'profile.ratingAvg': -1, login: 1 });
  return users.map(toCatalog);
}

async function updateUser(actorId, id, data) {
  assertOwner(actorId, id);
  const user = await findUser(id);
  // проверка и запись login, email, password, profile, settings
  await user.save();
  return user.toPublic();
}""",
        "Листинг 28 – Чтение каталога пользователей и обновление профиля",
    )

    add_heading_styled(doc, "8.2 Service", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /services", "Посетитель", "Service.find активных услуг, при необходимости по providerId и category"],
            ["Скрытые услуги", "GET /services", "Авторизованный исполнитель", "Query active=all: выборка всех услуг, включая неактивные"],
            ["Одна запись", "GET /services/:id", "Посетитель", "Поиск по _id; скрытая услуга без токена не отдаётся"],
            ["Создание", "POST /services", "Фотограф или видеограф", "Service.save, providerId берётся из токена"],
            ["Изменение", "PATCH /services/:id", "Владелец услуги", "Обновление полей, цены, фото и признака isActive"],
            ["Удаление", "DELETE /services/:id", "Владелец услуги", "service.deleteOne"],
        ],
        [3.0, 4.6, 3.8, 5.6],
    )
    add_caption(doc, "Таблица 9 – Операции с моделью Service")
    add_code(
        doc,
        """async function createService(actorId, body = {}) {
  await requireProvider(actorId);
  const service = new Service({
    providerId: actorId,
    title: assertText(body.title, 'Укажите название услуги'),
    category: assertText(body.category, 'Укажите категорию'),
    price: parsePrice(body.price),
    photos: body.photos === undefined ? [] : parsePhotos(body.photos),
    isActive: body.isActive !== false,
  });
  await save(service);
  return toData(service);
}""",
        "Листинг 29 – Создание услуги исполнителем",
    )

    add_heading_styled(doc, "8.3 PortfolioItem", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /portfolio-items", "Посетитель", "Query ownerId, сортировка pinned, sortOrder, createdAt"],
            ["Одна запись", "GET /portfolio-items/:id", "Авторизованный пользователь", "PortfolioItem.findById"],
            ["Создание", "POST /portfolio-items", "Исполнитель", "Запись с ownerId текущего пользователя"],
            ["Изменение", "PATCH /portfolio-items/:id", "Владелец", "Обновление url, kind, pinned, sortOrder, caption"],
            ["Удаление", "DELETE /portfolio-items/:id", "Владелец", "item.deleteOne"],
        ],
        [3.0, 5.2, 3.4, 5.4],
    )
    add_caption(doc, "Таблица 10 – Операции с моделью PortfolioItem")

    add_heading_styled(doc, "8.4 AvailabilitySlot", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /availability-slots", "Посетитель", "Поиск по serviceId или providerId, фильтр status"],
            ["Одна запись", "GET /availability-slots/:id", "Авторизованный пользователь", "AvailabilitySlot.findById"],
            ["Создание", "POST /availability-slots", "Владелец услуги", "Создание окна со статусом open"],
            ["Изменение", "PATCH /availability-slots/:id", "Владелец", "Сдвиг времени только у свободного окна"],
            ["Удаление", "DELETE /availability-slots/:id", "Владелец", "Удаление только свободного окна"],
            ["Занятие окна", "создание заказа", "Клиент", "status = booked, orderId = id заказа"],
            ["Освобождение", "отмена или удаление заказа", "Участник заказа", "status = open, orderId = null"],
        ],
        [3.0, 5.2, 3.4, 5.4],
    )
    add_caption(doc, "Таблица 11 – Операции с моделью AvailabilitySlot")
    add_code(
        doc,
        """async function createAvailabilitySlot(actorId, body = {}) {
  await requireProvider(actorId);
  const service = await findService(body.serviceId);
  if (!sameId(service.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);
  const slot = new AvailabilitySlot({
    providerId: actorId,
    serviceId: service.id,
    startsAt: assertDate(body.startsAt, 'Укажите начало окна'),
    endsAt: assertDate(body.endsAt, 'Укажите конец окна'),
    status: 'open',
  });
  await save(slot);
  return toData(slot);
}""",
        "Листинг 30 – Создание свободного окна съёмки",
    )

    add_heading_styled(doc, "8.5 Order", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /orders", "Участник", "Query as=client|provider, фильтр status"],
            ["Одна запись", "GET /orders/:id", "Клиент или исполнитель заказа", "Order.findById и проверка стороны"],
            ["Создание", "POST /orders", "Клиент", "Order.save со статусом pending, окно становится booked"],
            ["Смена статуса", "PATCH /orders/:id", "Клиент или исполнитель", "Проверка TRANSITIONS и запись нового статуса"],
            ["Материалы", "PATCH /orders/:id", "Исполнитель", "Запись delivery только у заказа со статусом done"],
            ["Удаление", "DELETE /orders/:id", "Участник", "Удаление pending-заказа клиентом или cancelled-заказа"],
        ],
        [3.0, 4.6, 3.6, 5.8],
    )
    add_caption(doc, "Таблица 12 – Операции с моделью Order")
    add_text(
        doc,
        "Клиент может отменить ожидающий или подтверждённый заказ. Исполнитель может "
        "подтвердить или отклонить ожидающую заявку, а подтверждённый заказ завершить "
        "или отменить. При отмене связанное окно снова становится свободным.",
    )

    add_heading_styled(doc, "8.6 CalendarEvent", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /calendar-events", "Исполнитель", "Поиск своих событий, фильтр from/to по startsAt"],
            ["Одна запись", "GET /calendar-events/:id", "Владелец", "Проверка providerId"],
            ["Создание", "POST /calendar-events", "Исполнитель", "CalendarEvent.save"],
            ["Изменение", "PATCH /calendar-events/:id", "Владелец", "Обновление названия, интервала и заметки"],
            ["Удаление", "DELETE /calendar-events/:id", "Владелец", "event.deleteOne"],
        ],
        [3.0, 5.2, 3.4, 5.4],
    )
    add_caption(doc, "Таблица 13 – Операции с моделью CalendarEvent")

    add_heading_styled(doc, "8.7 Conversation", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /conversations", "Участник", "Поиск диалогов, где participantIds содержит текущего пользователя"],
            ["Одна запись", "GET /conversations/:id", "Участник", "Проверка членства в диалоге"],
            ["Создание", "POST /conversations", "Авторизованный пользователь", "Поиск по pairKey или создание нового диалога"],
            ["Прочтение", "PATCH /conversations/:id", "Участник", "unread текущего пользователя = 0, чужие сообщения получают status read"],
            ["Удаление", "DELETE /conversations/:id", "Участник", "Удаление сообщений диалога и самого диалога"],
        ],
        [3.0, 5.0, 3.4, 5.6],
    )
    add_caption(doc, "Таблица 14 – Операции с моделью Conversation")
    add_code(
        doc,
        """async function createConversation(actorId, body = {}) {
  const otherId = assertId(body.participantId, 'Пользователь не найден');
  const pairKey = [String(actorId), String(otherId)].sort().join(':');
  const existing = await Conversation.findOne({ pairKey });
  if (existing) return { conversation: present(existing), created: false };

  const conversation = new Conversation({
    participantIds: [actorId, otherId],
    pairKey,
    unread: { [actorId]: 0, [otherId]: 0 },
  });
  await save(conversation, 'Диалог уже есть');
  return { conversation: present(conversation), created: true };
}""",
        "Листинг 31 – Создание диалога или возврат уже существующего",
    )

    add_heading_styled(doc, "8.8 Message", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /messages", "Участник диалога", "Обязательный query conversationId, сортировка по createdAt"],
            ["Одна запись", "GET /messages/:id", "Участник диалога", "Поиск сообщения и проверка диалога"],
            ["Создание", "POST /messages", "Участник диалога", "Message.save, увеличение unread получателя, обновление lastMessage"],
            ["Изменение", "PATCH /messages/:id", "Автор или собеседник", "Автор меняет text, собеседник меняет status"],
            ["Удаление", "DELETE /messages/:id", "Автор", "Удаление сообщения и пересчёт последнего текста диалога"],
        ],
        [3.0, 4.6, 3.6, 5.8],
    )
    add_caption(doc, "Таблица 15 – Операции с моделью Message")

    add_heading_styled(doc, "8.9 Review", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /reviews", "Посетитель", "Фильтр по providerId, authorId или serviceId"],
            ["Одна запись", "GET /reviews/:id", "Авторизованный пользователь", "Review.findById"],
            ["Создание", "POST /reviews", "Клиент завершённого заказа", "Review.save, запись reviewId в заказ, пересчёт рейтинга"],
            ["Изменение", "PATCH /reviews/:id", "Автор", "Обновление rating и text, повторный пересчёт рейтинга"],
            ["Удаление", "DELETE /reviews/:id", "Автор", "Сброс order.reviewId, удаление отзыва, пересчёт рейтинга"],
        ],
        [3.2, 3.8, 4.0, 5.2],
    )
    add_caption(doc, "Таблица 16 – Операции с моделью Review")
    add_code(
        doc,
        """async function refreshRating(providerId) {
  const stats = await Review.aggregate([
    { $match: { providerId: new mongoose.Types.ObjectId(String(providerId)) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const ratingAvg = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
  const reviewCount = stats[0] ? stats[0].count : 0;
  await User.updateOne(
    { _id: providerId },
    { $set: { 'profile.ratingAvg': ratingAvg, 'profile.reviewCount': reviewCount } },
  );
}""",
        "Листинг 32 – Пересчёт рейтинга исполнителя после изменения отзывов",
    )

    add_heading_styled(doc, "8.10 Favorite", 2)
    add_table(
        doc,
        ["Операция", "Метод API", "Кто выполняет", "Что происходит в базе"],
        [
            ["Список", "GET /favorites", "Владелец", "Favorite.find по userId, фильтр targetType"],
            ["Одна запись", "GET /favorites/:id", "Владелец", "Проверка userId"],
            ["Создание", "POST /favorites", "Авторизованный пользователь", "Проверка существования цели и Favorite.save"],
            ["Изменение", "PATCH /favorites/:id", "Владелец", "Смена targetType и targetId"],
            ["Удаление", "DELETE /favorites/:id", "Владелец", "favorite.deleteOne"],
        ],
        [3.0, 4.6, 3.8, 5.6],
    )
    add_caption(doc, "Таблица 17 – Операции с моделью Favorite")
    add_code(
        doc,
        """async function createFavorite(actorId, body = {}) {
  const targetType = assertTargetType(body.targetType);
  await assertTarget(targetType, body.targetId);
  const favorite = new Favorite({
    userId: actorId,
    targetType,
    targetId: body.targetId,
  });
  await save(favorite, 'Уже в избранном');
  return toData(favorite);
}""",
        "Листинг 33 – Добавление специалиста или съёмки в избранное",
    )

    add_heading_styled(doc, "9 Проверка работоспособности", 1)
    add_text(
        doc,
        "Работоспособность проверялась на запущенных клиенте и сервере. Каталог, публичные "
        "страницы, вход под демонстрационными учётными записями, кабинеты клиента и фотографа "
        "открывались в браузере и отображали данные из MongoDB. Создание заявки занимает "
        "свободное окно, исполнитель видит заявку в своём списке, клиент видит её статус. "
        "Сообщения сохраняются в диалоге, отзыв влияет на рейтинг исполнителя, избранное "
        "сохраняется между переходами по страницам.",
    )
    add_text(
        doc,
        "Для проверки использовались демонстрационные записи: клиент anna, фотограф maria "
        "и видеограф из каталога. Пароль демонстрационных учётных записей — Demo12345.",
    )

    doc.add_page_break()
    add_heading_styled(doc, "10 Вывод", 1)
    add_text(
        doc,
        "В ходе лабораторной работы реализован полный функционал веб-приложения для поиска "
        "фотографов и видеографов и бронирования съёмок. Клиентский интерфейс покрывает "
        "каталог, публичные страницы, авторизацию и кабинеты двух ролей. Сервер предоставляет "
        "REST API, проверяет токены и права доступа. База данных хранит пользователей, услуги, "
        "портфолио, окна доступности, заказы, события календаря, диалоги, сообщения, отзывы "
        "и избранное. Для каждой модели реализованы операции чтения, создания, изменения и удаления "
        "с учётом роли пользователя и текущего состояния связанных записей.",
    )
    add_text(
        doc,
        "Связь интерфейса с сервером построена на REST-запросах: публичные страницы читают "
        "каталог без токена, а действия в кабинете выполняются с access-токеном и обновлением "
        "сессии. Заказ связывает клиента, исполнителя, съёмку и свободное окно, поэтому смена "
        "статуса заявки сразу отражается в календаре бронирования и в списках обеих сторон.",
    )
    add_text(
        doc,
        "Поставленное задание выполнено: пользовательский интерфейс работает вместе с сервером "
        "и базой данных, права клиента, фотографа и видеографа разделены, а основные функции "
        "приложения проверены на демонстрационных данных.",
    )

    doc.save(OUT)
    print(f"saved {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    build()
