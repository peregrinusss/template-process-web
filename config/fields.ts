/**
 * Поля формы и подсказки для всех ключей шаблонов.
 *
 * Три слоя:
 *  1. SHARED_FIELDS - общие поля, которые вводит пользователь;
 *  2. AUTHOR_FIELDS - поля, которые вводятся для каждого автора;
 *  3. COMPUTED_TAGS - теги, которые вычисляются автоматически и в форме не показываются.
 *
 * getTagHint(tag) даёт подсказку для любого ключа из шаблонов:
 * key_ria_title, key_ria_author1_snils, key_ria_authorX_snils, key_ria_authorX2_snils и т. д.
 */

export type FieldType =
  | "text"
  | "textarea"
  | "date"
  | "listing"
  | "email"
  | "number"
  | "radio";

export type FieldGroup = "object" | "department" | "rudn" | "author";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  hint: string;
  type: FieldType;
  group: FieldGroup;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  defaultValue?: string;
  options?: FieldOption[];
  wide?: boolean;
  mono?: boolean;
}

export const NO_RESEARCH_TOPIC = "Работа выполнена вне темы НИР";

export const TAG_PREFIX = "key_ria_";

export const FIELD_GROUPS: Record<FieldGroup, { title: string; hint: string }> =
  {
    object: {
      title: "Объект регистрации",
      hint: "Сведения о программе для ЭВМ или базе данных",
    },
    department: {
      title: "Подразделение",
      hint: "Структурное подразделение РУДН, где создан объект",
    },
    rudn: {
      title: "Подписанты РУДН",
      hint: "Меняются редко - обычно достаточно проверить значения по умолчанию",
    },
    author: {
      title: "Авторы",
      hint: "Расположите авторов по вкладу в создание РИД. Первым укажите автора с наибольшим вкладом.",
    },
  };

// Тип объекта: из выбранного варианта вычисляются type_long, type_short, type_x_*

export type ObjectType = "pr" | "bd59" | "bd34";

export const OBJECT_TYPES: Record<
  ObjectType,
  { label: string; long: string; short: string }
> = {
  pr: {
    label: "Программа для ЭВМ",
    long: "Программа для ЭВМ",
    short: "ПрЭВМ",
  },
  bd59: {
    label:
      "База данных, государственная регистрация которой осуществляется в соответствии с пунктом 4 статьи 1259 ГК РФ",
    long: "База данных",
    short: "БД",
  },
  bd34: {
    label:
      "База данных, государственная регистрация которой осуществляется в соответствии с пунктом 3 статьи 1334 ГК РФ",
    long: "База данных",
    short: "БД",
  },
};

// Отметка в чекбоксах заявления: «(отметить [X])».
export const CHECK_MARK = "[X]";
export const CHECK_EMPTY = "[  ]";

// 1. Общие поля

export const SHARED_FIELDS: FieldDef[] = [
  // Объект регистрации
  {
    key: "type",
    label: "Тип объекта",
    hint: "Определяет название объекта и отметку [X] в заявлении и согласиях",
    type: "radio",
    wide: true,
    group: "object",
    required: true,
    defaultValue: "pr",
    options: (Object.keys(OBJECT_TYPES) as ObjectType[]).map((value) => ({
      value,
      label: OBJECT_TYPES[value].label,
    })),
  },
  {
    key: "title",
    label: "Название",
    hint: "Укажите полное название программы или базы данных для свидетельства. Начните с заглавной буквы, если в названии не предусмотрено другое написание. Точку в конце не ставьте.",
    type: "text",
    group: "object",
    wide: true,
    required: true,
    minLength: 4,
    placeholder: "Генератор пакета документов для регистрации РИД",
  },
  {
    key: "annotation",
    label: "Аннотация",
    hint: "Опишите назначение, состав и функции РИД сплошным текстом. Используйте формулировки «Программа предназначена для…», «Программа содержит…», «Программа включает…» и «Программа выполняет…». По 1–2 предложения на каждую часть. Минимум 150 символов.",
    type: "textarea",
    group: "object",
    required: true,
    minLength: 150,
    placeholder: "Программа предназначена для…",
  },
  {
    key: "specification",
    label: "Индивидуализирующие признаки",
    hint: "Перенесите из аннотации первую часть с описанием назначения РИД. Для программы это часть «Программа предназначена для…». Минимум 30 символов.",
    type: "textarea",
    group: "object",
    required: true,
    minLength: 30,
    placeholder:
      "Программа предназначена для подготовки документов на регистрацию РИД…",
  },
  {
    key: "programming_language",
    label: "Язык программирования",
    hint: "Укажите язык программирования. Если версия или диалект важны, добавьте их к названию. Несколько языков перечислите через запятую.",
    type: "text",
    group: "object",
    required: true,
    placeholder: "TypeScript 5.5, Python 3.12",
  },
  {
    key: "code_size",
    label: "Объём программы",
    hint: "Укажите размер файла с титульным листом и полным программным кодом в КБ или МБ.",
    type: "text",
    group: "object",
    placeholder: "120 КБ",
  },
  {
    key: "code",
    label: "Программный код",
    hint: "Выберите документ Word (.docx). Текст появится после титульного листа листинга.",
    type: "listing",
    group: "object",
    required: true,
    wide: true,
  },
  {
    key: "nir",
    label: "Тема НИР (НИОКР)",
    hint: "Если РИД создан в рамках НИР или НИОКР, укажите номер и название темы. В остальных случаях можно написать «Работа выполнена вне темы НИР».",
    type: "text",
    group: "object",
    required: true,
    minLength: 5,
    placeholder: "Работа выполнена вне темы НИР",
  },
  {
    key: "year",
    label: "Год",
    hint: "Укажите год разработки РИД. Веб-форма по умолчанию подставляет текущий год. Выбранный год также попадёт в даты документов, на обложку и титульный лист.",
    type: "number",
    group: "object",
    required: true,
    defaultValue: String(new Date().getFullYear()),
  },
  {
    key: "address",
    label: "E-mail авторов для переписки",
    hint: "Электронный адрес, на который направляются сообщения по договору (п. 9.9 договора)",
    type: "email",
    group: "object",
    required: true,
    placeholder: "ivanov_ii@pfur.ru",
  },

  // Подразделение
  {
    key: "department_title",
    label: "Структурное подразделение",
    hint: "Укажите официальное название подразделения, в рамках которого разработан РИД, по организационной структуре РУДН.",
    type: "text",
    group: "department",
    wide: true,
    required: true,
    placeholder: "Факультет физико-математических и естественных наук",
  },
  {
    key: "department_contacts",
    label: "Контакты подразделения",
    hint: "Укажите один или несколько телефонов авторов для связи. Перечислите номера через запятую.",
    type: "text",
    group: "department",
    required: true,
    placeholder: "+7 (916) 000-00-01, +7 (910) 000-00-02",
  },
  {
    key: "docs_submission_responsible_fullname_short",
    label: "Ответственный за подачу документов",
    hint: "Укажите фамилию и инициалы автора, ответственного за подачу документов. Им может быть любой автор из списка.",
    type: "text",
    group: "department",
    required: true,
    placeholder: "Петров П. П.",
  },

  // Подписанты РУДН
  {
    key: "rector_fullname_long_rod",
    label: "Проректор - ФИО полностью в родительном падеже",
    hint: "Для преамбулы договора: «в лице первого проректора - проректора по научной работе …»",
    type: "text",
    group: "rudn",
    wide: true,
    required: true,
    minLength: 5,
    placeholder: "Иванова Ивана Ивановича",
  },
  {
    key: "rector_fullname_short",
    label: "Проректор - инициалы и фамилия",
    hint: "Для подписей в договоре и заявлении",
    type: "text",
    group: "rudn",
    required: true,
    minLength: 2,
    placeholder: "И. И. Иванов",
  },
  {
    key: "proxy",
    label: "Доверенность проректора",
    hint: "Номер и дата доверенности, на основании которой действует проректор",
    type: "text",
    group: "rudn",
    required: true,
    minLength: 5,
    placeholder: "№ 0000 от 01.01.2026",
  },
];

// 2. Поля автора

export const AUTHOR_FIELDS: FieldDef[] = [
  {
    key: "lastname",
    label: "Фамилия",
    hint: "В именительном падеже",
    type: "text",
    group: "author",
    required: true,
    placeholder: "Иванов",
  },
  {
    key: "firstname",
    label: "Имя",
    hint: "В именительном падеже",
    type: "text",
    group: "author",
    placeholder: "Иван",
  },
  {
    key: "middlename",
    label: "Отчество",
    hint: "Если отчества нет - оставьте пустым",
    type: "text",
    group: "author",
    placeholder: "Иванович",
  },
  {
    key: "dob",
    label: "Дата рождения",
    hint: "Введите дату в формате дд.мм.гггг или выберите её в календаре.",
    type: "date",
    group: "author",
    required: true,
  },
  {
    key: "citizenship",
    label: "Гражданство",
    hint: "Для заявления в Роспатент и согласия автора",
    type: "text",
    group: "author",
    required: true,
    defaultValue: "Российская Федерация",
  },
  {
    key: "address",
    label: "Адрес регистрации",
    hint: "Укажите адрес регистрации полностью: индекс, страна, регион, населённый пункт, улица, дом, корпус и квартира при наличии.",
    type: "text",
    group: "author",
    wide: true,
    required: true,
    placeholder: "117198, Россия, г. Москва, ул. Миклухо-Маклая, д. 6, кв. 1",
  },
  {
    key: "id_document",
    label: "Документ, удостоверяющий личность",
    hint: "Укажите вид документа, серию и номер, кем и когда выдан. Для паспорта РФ добавьте код подразделения.",
    type: "text",
    group: "author",
    wide: true,
    required: true,
    placeholder:
      "паспорт РФ 45 00 № 123456, выдан ГУ МВД России по г. Москве (код подразделения 770-001), дата выдачи 01.01.2020",
  },
  {
    key: "snils",
    label: "СНИЛС",
    hint: "11 цифр в формате XXX-XXX-XXX XX",
    type: "text",
    group: "author",
    required: true,
    placeholder: "123-456-789 00",
  },
  {
    key: "post",
    label: "Должность / статус",
    hint: "Для уведомления о создании РИД: должность, либо «студент», «аспирант»",
    type: "text",
    group: "author",
    required: true,
    placeholder: "доцент кафедры информационных технологий",
  },
  {
    key: "contribution",
    label: "Творческий вклад",
    hint: "Перечислите вклад автора через запятую. Длина описания - от 16 до 150 символов. В совокупности по авторам опишите постановку задачи, разработку алгоритма и написание кода.",
    type: "textarea",
    group: "author",
    required: true,
    minLength: 16,
    maxLength: 150,
    placeholder: "Разработка архитектуры и алгоритма генерации документов",
  },
  {
    key: "data",
    label: "Реквизиты для платежа",
    hint: "Укажите ИНН из 10 цифр и КПП из 9 цифр.",
    type: "text",
    group: "author",
    required: true,
    placeholder: "ИНН 7700000000, КПП 770001001",
  },
  {
    key: "bank",
    label: "Банк получателя",
    hint: "Укажите наименование банка, БИК, корреспондентский счёт банка и расчётный счёт автора.",
    type: "text",
    group: "author",
    wide: true,
    required: true,
    placeholder:
      "ПАО Сбербанк, БИК 044525225, к/с 30101810400000000225, р/с 40817810000000000000",
  },
  {
    key: "profit",
    label: "Доля вознаграждения, %",
    hint: "Сумма долей всех авторов должна быть 100%. Если не заполнять - делится поровну",
    type: "number",
    group: "author",
    placeholder: "100",
  },
];

// 3. Вычисляемые теги (в форме не показываются)

export interface ComputedTagDef {
  label: string;
  hint: string;
  from: string;
}

// Общие вычисляемые теги (полные имена).
export const COMPUTED_SHARED_TAGS: Record<string, ComputedTagDef> = {
  key_ria_authors: {
    label: "Список авторов",
    hint: "Цикл по авторам {#key_ria_authors}…{/key_ria_authors}: внутри доступны поля key_ria_authorX_*",
    from: "authors[]",
  },
  key_ria_type_long: {
    label: "Тип объекта (полностью)",
    hint: "Полное название типа объекта: «Программа для ЭВМ» / «База данных»",
    from: "type",
  },
  key_ria_type_short: {
    label: "Тип объекта (сокращённо)",
    hint: "Сокращённое название типа объекта: «ПрЭВМ» / «БД»",
    from: "type",
  },
  key_ria_type_x_pr: {
    label: "Отметка «Программа для ЭВМ»",
    hint: "Отметка [X], если регистрируется программа для ЭВМ",
    from: "type",
  },
  key_ria_type_x_bd59: {
    label: "Отметка «БД, ст. 1259»",
    hint: "Отметка [X], если регистрируется БД по п. 4 ст. 1259 ГК РФ",
    from: "type",
  },
  key_ria_type_x_bd34: {
    label: "Отметка «БД, ст. 1334»",
    hint: "Отметка [X], если регистрируется БД по п. 3 ст. 1334 ГК РФ",
    from: "type",
  },
  key_ria_authors_short: {
    label: "Авторы (кратко)",
    hint: "Список авторов через запятую: «Иванов И. И., Петров П. П.»",
    from: "authors[].fullname_short",
  },
  key_ria_authors_count: {
    label: "Количество авторов",
    hint: "Общее количество авторов",
    from: "authors.length",
  },
  key_ria_exemplar: {
    label: "Число экземпляров договора",
    hint: "Число экземпляров договора: по одному каждому автору, РУДН и Роспатенту",
    from: "authors.length + 2",
  },
  key_ria_docs_x_addition: {
    label: "Отметка «Дополнение к заявлению»",
    hint: "Отметка [X] в перечне документов заявления, если есть дополнение (авторов больше одного)",
    from: "authors.length > 1",
  },
  key_ria_docs_addition_sheetscount: {
    label: "Листов дополнения",
    hint: "Количество листов дополнения к заявлению (по одному на каждых трёх дополнительных авторов)",
    from: "ceil((authors.length - 1) / 3)",
  },
};

// Вычисляемые поля автора (суффиксы после authorN_ / authorX_).
export const COMPUTED_AUTHOR_TAGS: Record<string, ComputedTagDef> = {
  fullname_long: {
    label: "ФИО полностью",
    hint: "Фамилия, имя и отчество полностью",
    from: "lastname + firstname + middlename",
  },
  fullname_short: {
    label: "Фамилия и инициалы",
    hint: "Фамилия и инициалы: «Иванов И. И.»",
    from: "lastname + firstname + middlename",
  },
  dob_day: {
    label: "День рождения",
    hint: "День рождения, две цифры",
    from: "dob",
  },
  dob_month: {
    label: "Месяц рождения",
    hint: "Месяц рождения, две цифры",
    from: "dob",
  },
  dob_year: {
    label: "Год рождения",
    hint: "Год рождения, четыре цифры",
    from: "dob",
  },
  n: {
    label: "Номер автора",
    hint: "Порядковый номер автора (1, 2, 3…)",
    from: "позиция в списке авторов",
  },
};

// Поиск подсказки для любого ключа из шаблонов

const sharedByKey = new Map(SHARED_FIELDS.map((f) => [f.key, f]));
const authorByKey = new Map(AUTHOR_FIELDS.map((f) => [f.key, f]));

/** key_ria_author1_snils, key_ria_authorX_snils, key_ria_authorX2_snils -> { slot, field } */
const AUTHOR_TAG_RE = /^key_ria_author(\d+|X\d*)_(.+)$/;

export interface TagInfo {
  tag: string;
  label: string;
  hint: string;
  computed: boolean;
  authorSlot?: string;
}

function slotLabel(slot: string): string {
  if (/^\d+$/.test(slot)) return `автор ${slot}`;
  if (slot === "X") return "текущий автор";
  return `автор ${slot.slice(1)} в группе дополнения`;
}

export function getTagHint(tag: string): TagInfo | undefined {
  const computedShared = COMPUTED_SHARED_TAGS[tag];
  if (computedShared) {
    return {
      tag,
      label: computedShared.label,
      hint: computedShared.hint,
      computed: true,
    };
  }

  const m = tag.match(AUTHOR_TAG_RE);
  if (m) {
    const [, slot, key] = m;
    const field = authorByKey.get(key);
    if (field) {
      return {
        tag,
        label: `${field.label} (${slotLabel(slot)})`,
        hint: field.hint,
        computed: false,
        authorSlot: slot,
      };
    }
    const computed = COMPUTED_AUTHOR_TAGS[key];
    if (computed) {
      return {
        tag,
        label: `${computed.label} (${slotLabel(slot)})`,
        hint: computed.hint,
        computed: true,
        authorSlot: slot,
      };
    }
    return undefined;
  }

  if (tag.startsWith(TAG_PREFIX)) {
    const field = sharedByKey.get(tag.slice(TAG_PREFIX.length));
    if (field)
      return { tag, label: field.label, hint: field.hint, computed: false };
  }
  return undefined;
}
