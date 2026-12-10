import {
  createRoot,
  testOutsideId,
  testRootId,
  tick,
} from '@consta/uikit/__internal__/src/utils/vitest';
import { presetGpnDefault, Theme } from '@consta/uikit/Theme';
import { clearStack, context, top, wrap } from '@reatom/core';
import { reatomContext } from '@reatom/react';
import { act, fireEvent } from '@testing-library/react';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { cnDataCell } from '##/components/DataCell';

import { cnDatePickerCell, DatePickerCell } from '../DatePickerCell';

createRoot();
clearStack();

/**
 * testId - идентификатор data-testid, используемый для поиска компонента в тестах.
 */
const testId = cnDatePickerCell();

type AttachmentProps = React.ComponentProps<typeof DatePickerCell>;

/**
 * Root используется повторно, пока контейнер не сменился (createRoot() из uikit
 * создаёт новый блок на каждый тест): повторный ReactDOM.createRoot() на том
 * же узле роняет React-предупреждение и теряет обновления при rerender.
 */
let root: ReactDOM.Root | null = null;
let rootContainer: Element | null = null;

const renderComponent = (props: AttachmentProps) => {
  const container = document.querySelector(
    `*[data-test-block=${testRootId()}]`,
  ) as Element;

  if (!root || rootContainer !== container) {
    root?.unmount();
    root = ReactDOM.createRoot(container);
    rootContainer = container;
  }

  act(() => {
    root?.render(
      <reatomContext.Provider value={top()}>
        <Theme preset={presetGpnDefault}>
          <DatePickerCell data-testid={testId} {...props} />
        </Theme>
      </reatomContext.Provider>,
    );
  });
};

/**
 * Размонтирование до teardown'а createRoot(): иначе висящие root'ы и их
 * обработчики mousedown остаются на document и обновляют уже удалённые
 * контейнеры, что роняет removeChild и задерживает рендер следующего теста.
 */
afterEach(() => {
  act(() => {
    root?.unmount();
  });
  root = null;
  rootContainer = null;
});

/**
 * Для не-дефолтных типов ComponentProps разворачивает generic в тип с
 * дефолтным значением 'date', поэтому типовые пропсы (type и т.п.) недоступны.
 * Хелпер обходит это ограничение.
 */
const renderComponentRaw = (props: Record<string, unknown>) => {
  renderComponent(props as unknown as AttachmentProps);
};

const getRender = () =>
  document.querySelector(
    `*[data-test-block=${testRootId()}] *[data-testid=${testId}]`,
  ) as HTMLDivElement;

/** Обёртка DatePicker внутри ячейки (класс Field). */
const getField = () =>
  getRender().querySelector(`.${cnDatePickerCell('Field')}`);

/** Поле ввода в режиме редактирования. */
const getInput = () => getRender().querySelector('input') as HTMLInputElement;

/** Все поля ввода в режиме редактирования (у range-типов их два). */
const getInputs = () =>
  Array.from(getRender().querySelectorAll('input')) as HTMLInputElement[];

const getOutside = () =>
  document.querySelector(
    `*[data-test-block=${testOutsideId()}]`,
  ) as HTMLDivElement;

/**
 * Выпадающий календарь: DatePicker рендерит его в портале за пределами
 * тестового блока, поэтому искать нужно по всему document.
 */
const getDropdown = () =>
  document.querySelector(`.${cnDatePickerCell('Dropdown')}`);

/** Кнопка дня в календаре. */
const getDayButton = (day: string) =>
  Array.from(getDropdown()?.querySelectorAll('button') ?? []).find(
    (button) => button.textContent?.trim() === day,
  );

/** Переключает ячейку в режим редактирования двойным кликом. */
const enterEditMode = async () => {
  fireEvent.doubleClick(getRender());
  await wrap(tick());
};

/**
 * Второй tick нужен для открытия календаря: dropdownOpen выставляется
 * эффектом после sleep(1), а tick() flush'ит только rAF и sleep(0).
 */
const enterEditModeWithDropdown = async () => {
  fireEvent.doubleClick(getRender());
  await wrap(tick());
  await wrap(tick());
};

const value = new Date(2020, 0, 15);
const withTime = new Date(2020, 0, 15, 12, 30, 45);
const rangeEnd = new Date(2020, 0, 20);

describe('Компонент DatePickerCell', () => {
  describe('рендер корневого элемента', () => {
    test('должен рендериться без ошибок и с базовым классом', () =>
      context.start(async () => {
        expect(() => renderComponent({ value })).not.toThrow();

        const render = getRender();

        expect(render).toBeTruthy();
        expect(render).toHaveClass(...cnDatePickerCell().split(' '));
        expect(render.tagName).toBe('DIV');
      }));

    test('должен пробрасывать className', () =>
      context.start(async () => {
        renderComponent({ value, className: 'custom-class' });

        expect(getRender().className).toContain('custom-class');
      }));

    test('должен пробрасывать прочие атрибуты div через ...otherProps', () =>
      context.start(async () => {
        renderComponent({ 'value': value, 'aria-label': 'cell' });

        expect(getRender().getAttribute('aria-label')).toBe('cell');
      }));

    test('должен пробрасывать ref на корневой элемент', () =>
      context.start(async () => {
        const ref = React.createRef<HTMLDivElement>();

        renderComponent({ value, ref });

        expect(ref.current).toBe(getRender());
      }));

    test('по умолчанию используется размер m', () =>
      context.start(async () => {
        renderComponent({ value });

        expect(getRender()).toHaveClass(
          ...cnDatePickerCell({ size: 'm' }).split(' '),
        );
      }));

    test('применяет модификатор размера s', () =>
      context.start(async () => {
        renderComponent({ value, size: 's' });

        const render = getRender();

        expect(render).toHaveClass(
          ...cnDatePickerCell({ size: 's' }).split(' '),
        );
        expect(render).not.toHaveClass(
          ...cnDatePickerCell({ size: 'm' }).split(' '),
        );
      }));

    test('по умолчанию data-cell-edit-mode=false', () =>
      context.start(async () => {
        renderComponent({ value });

        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('false');
      }));

    test('не задаёт data-cell-status в режиме чтения', () =>
      context.start(async () => {
        renderComponent({ value, status: 'alert' });

        expect(getRender().getAttribute('data-cell-status')).toBeNull();
      }));
  });

  describe('режим чтения (read mode)', () => {
    test('должен рендерить форматированное значение по умолчанию', () =>
      context.start(async () => {
        renderComponent({ value });

        expect(getRender().textContent).toContain('15.01.2020');
      }));

    test('должен учитывать свойство format в режиме чтения', () =>
      context.start(async () => {
        renderComponent({ value, format: 'yyyy-MM-dd' });

        expect(getRender().textContent).toContain('2020-01-15');
      }));

    test('должен вызывать readModeRender со значением', () =>
      context.start(async () => {
        const readModeRender = vi.fn();

        renderComponent({ value, readModeRender });

        expect(readModeRender).toHaveBeenCalledWith(value);
      }));

    test('должен рендерить результат readModeRender', () =>
      context.start(async () => {
        renderComponent({
          value,
          readModeRender: () => <span data-read-mode>значение</span>,
        });

        expect(getRender().querySelector('[data-read-mode]')).toBeTruthy();
      }));

    test('не должен рендерить поле в режиме чтения', () =>
      context.start(async () => {
        renderComponent({ value });

        expect(getField()).toBeNull();
        expect(getInput()).toBeNull();
      }));

    test('не должен рендерить контент при отсутствии значения', () =>
      context.start(async () => {
        renderComponent({ value: null });

        expect(
          getRender().querySelector(`.${cnDataCell('ContentSlot')}`),
        ).toBeNull();
      }));

    test('должен использовать резервный формат при некорректном format', () =>
      context.start(async () => {
        // date-fns бросает RangeError на 'ZZZ', formatDate должен вернуться
        // к формату по умолчанию, а не уронить рендер ячейки.
        renderComponent({ value, format: 'ZZZ' });

        expect(getRender().textContent).toContain('15.01.2020');
      }));

    test('не должен рендерить разделитель для диапазона с одним значением', () =>
      context.start(async () => {
        renderComponentRaw({ value: [value, null], type: 'date-range' });

        expect(getRender().textContent).toBe('15.01.2020');
      }));

    test('должен рендерить пустой контент для пустого диапазона', () =>
      context.start(async () => {
        renderComponentRaw({ value: [], type: 'date-range' });

        expect(getRender().textContent).toBe('');
        expect(
          getRender().querySelector(`.${cnDataCell('ContentSlot')}`),
        ).toBeTruthy();
      }));

    test('должен вызывать readModeRender с массивом для диапазона', () =>
      context.start(async () => {
        const readModeRender = vi.fn();

        renderComponentRaw({
          value: [value, rangeEnd],
          type: 'date-range',
          readModeRender,
        });

        expect(readModeRender).toHaveBeenCalledWith([value, rangeEnd]);
      }));

    test('не должен рендерить leftSide и rightSide в режиме чтения', () =>
      context.start(async () => {
        renderComponent({ value, leftSide: 'от', rightSide: 'до' });

        expect(getRender().textContent).not.toContain('от');
        expect(getRender().textContent).not.toContain('до');
      }));
  });

  describe('режим редактирования (edit mode)', () => {
    test('двойной клик переключает в режим редактирования', () =>
      context.start(async () => {
        renderComponent({ value });
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('false');
        await wrap(enterEditMode());
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');
        expect(getField()).toBeTruthy();
        expect(getInput()).toBeTruthy();
      }));
    test('должен передавать значение в поле', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditMode());
        expect(getInput()?.value).toBe('15.01.2020');
      }));
    test('должен фокусировать поле при входе в режим редактирования', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditMode());
        expect(document.activeElement).toBe(getInput());
      }));
    test('должен передавать placeholder в поле', () =>
      context.start(async () => {
        renderComponent({ value, placeholder: 'Выберите дату' });
        await wrap(enterEditMode());
        expect(getInput()?.getAttribute('placeholder')).toBe('Выберите дату');
      }));
    test('должен передавать disabled в поле', () =>
      context.start(async () => {
        renderComponent({ value, disabled: true });
        await wrap(enterEditMode());
        expect(getInput()?.disabled).toBe(true);
      }));
    test('клавиша Escape выходит из режима редактирования', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditMode());
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');
        fireEvent.keyDown(getRender(), { key: 'Escape' });
        await wrap(tick());
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('false');
        expect(getInput()).toBeNull();
      }));
    test('клик вне ячейки выходит из режима редактирования', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditMode());
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');
        // clickOutsideEffect слушает событие mousedown на document,
        // поэтому в тесте нужно диспатчить mouseDown, а не click
        fireEvent.mouseDown(getOutside());
        await wrap(tick());
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('false');
      }));
    test('readonly не позволяет войти в режим редактирования', () =>
      context.start(async () => {
        renderComponent({ value, readonly: true });
        await wrap(enterEditMode());
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('false');
        expect(getInput()).toBeNull();
      }));
    test('должен задавать data-cell-status в режиме редактирования', () =>
      context.start(async () => {
        renderComponent({ value, status: 'alert' });
        await wrap(enterEditMode());
        expect(getRender().getAttribute('data-cell-status')).toBe('alert');
      }));
    test('не должен передавать indicator в DataCell в режиме редактирования', () =>
      context.start(async () => {
        renderComponent({ value, indicator: 'alert' });
        expect(getRender()).toHaveClass(
          ...cnDataCell({ indicator: true }).split(' '),
        );
        await wrap(enterEditMode());
        expect(getRender()).not.toHaveClass(
          ...cnDataCell({ indicator: true }).split(' '),
        );
      }));
    test('должен задавать data-cell-status=warning при status=warning', () =>
      context.start(async () => {
        renderComponent({ value, status: 'warning' });
        await wrap(enterEditMode());
        expect(getRender().getAttribute('data-cell-status')).toBe('warning');
      }));
    test('должен сбрасывать data-cell-status и возвращать indicator после выхода', () =>
      context.start(async () => {
        renderComponent({ value, status: 'warning', indicator: 'alert' });
        await wrap(enterEditMode());
        expect(getRender().getAttribute('data-cell-status')).toBe('warning');

        fireEvent.keyDown(getRender(), { key: 'Escape' });
        await wrap(tick());

        expect(getRender().getAttribute('data-cell-status')).toBeNull();
        expect(getRender()).toHaveClass(
          ...cnDataCell({ indicator: true }).split(' '),
        );
      }));
    test('двойной клик по самому полю оставляет режим редактирования', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditMode());

        fireEvent.doubleClick(getField()!);
        await wrap(tick());

        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');
        expect(document.activeElement).toBe(getInput());
      }));
    test('disabled не блокирует вход в режим редактирования, но делает поле недоступным', () =>
      context.start(async () => {
        // onDoubleClick защищён только от readonly: disabled-ячейка так же
        // переходит в режим редактирования, как и в TextFieldCell, и значение
        // в ней изменить нельзя — поле рендерится с disabled.
        renderComponent({ value, disabled: true });

        await wrap(enterEditMode());

        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');
        expect(getInput()?.disabled).toBe(true);
      }));
    test('должен рендерить пустое поле при входе в режим редактирования без значения', () =>
      context.start(async () => {
        renderComponent({ value: null });
        await wrap(enterEditMode());

        expect(getField()).toBeTruthy();
        expect(getInput()?.value).toBe('');
      }));
  });

  describe('свойство inputRef', () => {
    test('должен вызывать inputRef с элементом input', () =>
      context.start(async () => {
        const inputRef = vi.fn();

        renderComponent({ value, inputRef });

        await wrap(enterEditMode());
        await wrap(tick());

        expect(inputRef).toHaveBeenCalled();
        expect(inputRef.mock.calls[0][0]).toBe(getInput());
      }));
  });

  describe('событие onChange', () => {
    test('должен вызывать onChange при вводе даты', () =>
      context.start(async () => {
        const onChange = vi.fn();

        renderComponent({ value, onChange });

        await wrap(enterEditMode());
        fireEvent.input(getInput(), { target: { value: '01.01.2021' } });

        expect(onChange).toHaveBeenCalled();
        const changed = onChange.mock.calls[0][0];
        expect(changed).toBeInstanceOf(Date);
        expect(changed.getFullYear()).toBe(2021);
        expect(changed.getMonth()).toBe(0);
        expect(changed.getDate()).toBe(1);
      }));
  });

  describe('проброс свойств в DataCell', () => {
    test('должен передавать level в DataCell', () =>
      context.start(async () => {
        renderComponent({ value, level: 2 });

        expect(
          getRender().style.getPropertyValue('--table-data-cell-level'),
        ).toBe('2');
      }));

    test('должен передавать lineClamp в DataCell', () =>
      context.start(async () => {
        renderComponent({ value, lineClamp: 2 });

        expect(
          getRender().style.getPropertyValue('--table-data-cell-line-clamp'),
        ).toBe('2');
      }));

    test('должен передавать truncate в DataCell', () =>
      context.start(async () => {
        renderComponent({ value, truncate: true });

        const contentSlot = getRender().querySelector(
          `.${cnDataCell('ContentSlot')}`,
        );

        expect(contentSlot).toHaveClass(
          ...cnDataCell('ContentSlot', { truncate: true }).split(' '),
        );
      }));

    test('должен передавать indicator в DataCell в режиме чтения', () =>
      context.start(async () => {
        renderComponent({ value, indicator: 'warning' });

        expect(getRender()).toHaveClass(
          ...cnDataCell({ indicator: true }).split(' '),
        );
        expect(
          getRender().style.getPropertyValue(
            '--table-data-cell-indicator-color',
          ),
        ).toContain('warning');
      }));
  });

  describe('типы DatePicker', () => {
    test('должен рендерить значение для типа year', () =>
      context.start(async () => {
        renderComponentRaw({ value, type: 'year' });

        expect(getRender().textContent).toContain('2020');
      }));

    test('должен рендерить значение для типа month', () =>
      context.start(async () => {
        renderComponentRaw({ value, type: 'month' });

        expect(getRender().textContent).toContain('01.2020');
      }));

    test('должен рендерить значение для типа date-time', () =>
      context.start(async () => {
        renderComponentRaw({ value: withTime, type: 'date-time' });

        expect(getRender().textContent).toBe('15.01.2020 12:30:45');
      }));

    test('должен рендерить значение для типа time', () =>
      context.start(async () => {
        renderComponentRaw({ value: withTime, type: 'time' });

        expect(getRender().textContent).toBe('12:30:45');
      }));

    test('должен рендерить диапазон дат для типа date-range', () =>
      context.start(async () => {
        renderComponentRaw({
          value: [new Date(2020, 0, 1), new Date(2020, 0, 10)],
          type: 'date-range',
        });

        expect(getRender().textContent).toContain('01.01.2020');
        expect(getRender().textContent).toContain('10.01.2020');
      }));

    test('должен рендерить диапазон с временем для типа date-time-range', () =>
      context.start(async () => {
        renderComponentRaw({
          value: [withTime, new Date(2020, 1, 1, 8, 0, 0)],
          type: 'date-time-range',
        });

        expect(getRender().textContent).toBe(
          '15.01.2020 12:30:45 — 01.02.2020 08:00:00',
        );
      }));

    test('должен рендерить диапазон годов для типа year-range', () =>
      context.start(async () => {
        renderComponentRaw({
          value: [new Date(2020, 0, 1), new Date(2021, 0, 1)],
          type: 'year-range',
        });

        expect(getRender().textContent).toBe('2020 — 2021');
      }));

    test('должен рендерить диапазон месяцев для типа month-range', () =>
      context.start(async () => {
        renderComponentRaw({
          value: [new Date(2020, 0, 1), new Date(2020, 1, 1)],
          type: 'month-range',
        });

        expect(getRender().textContent).toBe('01.2020 — 02.2020');
      }));
  });

  describe('выпадающий календарь', () => {
    test('должен открывать календарь при входе в режим редактирования', () =>
      context.start(async () => {
        renderComponent({ value });

        expect(getDropdown()).toBeNull();

        await wrap(enterEditModeWithDropdown());

        expect(getDropdown()).toBeTruthy();
      }));

    test('клик по календарю не должен выходить из режима редактирования', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditModeWithDropdown());

        // Календарь рендерится в портале: без ignoreClicksElementsAtom
        // клик по нему попал бы в clickOutsideEffect и закрыл редактирование.
        fireEvent.mouseDown(getDropdown()!);
        await wrap(tick());

        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');
      }));

    test('выбор дня в календаре должен вызывать onChange', () =>
      context.start(async () => {
        const onChange = vi.fn();

        renderComponent({ value, onChange });
        await wrap(enterEditModeWithDropdown());

        const dayButton = getDayButton('20');

        expect(dayButton).toBeTruthy();

        fireEvent.click(dayButton!);
        await wrap(tick());

        expect(onChange).toHaveBeenCalledTimes(1);

        const changed = onChange.mock.calls[0][0] as Date;

        expect(changed).toBeInstanceOf(Date);
        expect(changed.getMonth()).toBe(0);
        expect(changed.getDate()).toBe(20);
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');
      }));

    test('должен закрывать календарь при выходе из режима редактирования', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditModeWithDropdown());
        expect(getDropdown()).toBeTruthy();

        fireEvent.keyDown(getRender(), { key: 'Escape' });
        await wrap(tick());

        expect(getDropdown()).toBeNull();
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('false');
      }));

    test('выход при открытом календаре должен происходить после его закрытия', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditModeWithDropdown());

        fireEvent.keyDown(getRender(), { key: 'Escape' });

        // setFalseDelayed ждёт анимацию закрытия dropdown, поэтому синхронно
        // режим редактирования ещё активен.
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');

        await wrap(tick());

        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('false');
      }));

    test('клик вне ячейки при открытом календаре должен выйти из режима редактирования', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditModeWithDropdown());

        fireEvent.mouseDown(getOutside());
        await wrap(tick());

        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('false');
        expect(getDropdown()).toBeNull();
      }));

    test('должен пробрасывать dropdownClassName', () =>
      context.start(async () => {
        renderComponent({ value, dropdownClassName: 'custom-dropdown' });
        await wrap(enterEditModeWithDropdown());

        expect(getDropdown()).toHaveClass('custom-dropdown');
      }));

    test('должен пробрасывать dropdownRef', () =>
      context.start(async () => {
        const dropdownRef = React.createRef<HTMLDivElement>();

        renderComponent({ value, dropdownRef });
        await wrap(enterEditModeWithDropdown());

        expect(dropdownRef.current).toBe(getDropdown());
      }));
  });

  describe('диапазон в режиме редактирования', () => {
    test('должен рендерить два поля с значениями начала и конца', () =>
      context.start(async () => {
        renderComponentRaw({
          value: [value, rangeEnd],
          type: 'date-range',
        });

        await wrap(enterEditMode());

        expect(getInputs()).toHaveLength(2);
        expect(getInputs()[0].value).toBe('15.01.2020');
        expect(getInputs()[1].value).toBe('20.01.2020');
      }));

    test('должен вызывать onChange с массивом при вводе в поле начала', () =>
      context.start(async () => {
        const onChange = vi.fn();

        renderComponentRaw({
          value: [value, rangeEnd],
          type: 'date-range',
          onChange,
        });

        await wrap(enterEditMode());
        fireEvent.input(getInputs()[0], { target: { value: '01.01.2021' } });
        await wrap(tick());

        expect(onChange).toHaveBeenCalledTimes(1);

        const changed = onChange.mock.calls[0][0] as Date[];

        expect(Array.isArray(changed)).toBe(true);
        expect(changed[0]).toBeInstanceOf(Date);
        expect(changed[0]?.getFullYear()).toBe(2021);
      }));

    test('должен вызывать inputRef, переданный массивом', () =>
      context.start(async () => {
        const inputRef = vi.fn();

        renderComponentRaw({
          value: [value, rangeEnd],
          type: 'date-range',
          inputRef: [inputRef],
        });

        await wrap(enterEditMode());
        await wrap(tick());

        expect(inputRef).toHaveBeenCalledWith(getInputs()[0]);
      }));
  });

  describe('кнопка очистки (withClearButton)', () => {
    test('не должен рендерить кнопку очистки без withClearButton', () =>
      context.start(async () => {
        renderComponent({ value });

        await wrap(enterEditMode());
        await wrap(tick());

        expect(getField()?.querySelector('button')).toBeNull();
      }));

    test('должен рендерить кнопку очистки при withClearButton', () =>
      context.start(async () => {
        renderComponent({ value, withClearButton: true });

        await wrap(enterEditMode());
        await wrap(tick());

        expect(getField()?.querySelector('button')).toBeTruthy();
      }));

    test('клик по кнопке очистки должен вызывать onChange со значением null', () =>
      context.start(async () => {
        const onChange = vi.fn();

        renderComponent({ value, withClearButton: true, onChange });

        await wrap(enterEditMode());
        await wrap(tick());

        fireEvent.click(getField()!.querySelector('button')!);
        await wrap(tick());

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange.mock.calls[0][0]).toBeNull();
        expect(getRender().getAttribute('data-cell-edit-mode')).toBe('true');
      }));
  });

  describe('ошибка ввода (onError)', () => {
    test('должен вызывать onError при попытке ввести некорректную дату', () =>
      context.start(async () => {
        const onError = vi.fn();

        renderComponent({ value, onError });

        await wrap(enterEditMode());
        fireEvent.keyDown(getInput(), { key: 'Enter' });
        fireEvent.input(getInput(), { target: { value: '99.99.9999' } });
        await wrap(tick());

        expect(onError).toHaveBeenCalledTimes(1);
        expect(onError.mock.calls[0][0]).toMatchObject({
          type: 'invalidInputAttempt',
        });
      }));
  });

  describe('проброс свойств в DatePicker', () => {
    test('должен передавать id и name в поле', () =>
      context.start(async () => {
        renderComponent({ value, id: 'cell-id', name: 'cell-name' });

        await wrap(enterEditMode());

        expect(getInput()?.getAttribute('id')).toBe('cell-id');
        expect(getInput()?.getAttribute('name')).toBe('cell-name');
      }));

    test('должен передавать tabIndex в поле', () =>
      context.start(async () => {
        renderComponent({ value, tabIndex: 5 });

        await wrap(enterEditMode());

        expect(getInput()?.getAttribute('tabindex')).toBe('5');
      }));

    test('должен передавать ariaLabel в поле', () =>
      context.start(async () => {
        renderComponent({ value, ariaLabel: 'Ячейка с датой' });

        await wrap(enterEditMode());

        expect(getInput()?.getAttribute('aria-label')).toBe('Ячейка с датой');
      }));

    test('должен передавать readOnly в поле', () =>
      context.start(async () => {
        renderComponent({ value, readOnly: true });

        await wrap(enterEditMode());

        expect(getInput()?.readOnly).toBe(true);
      }));

    test('должен рендерить label и caption поля', () =>
      context.start(async () => {
        renderComponent({ value, label: 'Дата', caption: 'подсказка' });

        await wrap(enterEditMode());

        expect(getField()?.textContent).toContain('Дата');
        expect(getField()?.textContent).toContain('подсказка');
      }));

    test('должен рендерить leftSide и rightSide в режиме редактирования', () =>
      context.start(async () => {
        renderComponent({ value, leftSide: 'от', rightSide: 'до' });

        await wrap(enterEditMode());

        expect(getField()?.textContent).toContain('от');
        expect(getField()?.textContent).toContain('до');
      }));

    test('должен передавать размер поля в режиме редактирования', () =>
      context.start(async () => {
        renderComponent({ value, size: 's' });

        await wrap(enterEditMode());

        expect(getField()).toHaveClass('TextField_size_s');
      }));

    test('должен использовать clear view у поля', () =>
      context.start(async () => {
        renderComponent({ value });

        await wrap(enterEditMode());

        expect(getField()).toHaveClass('TextField_view_clear');
      }));

    test('не должен пробрасывать isMobile в DOM, если он не задан', () =>
      context.start(async () => {
        renderComponent({ value });

        await wrap(enterEditMode());

        expect(getRender().querySelector('[isMobile]')).toBeNull();
      }));

    test('должен пробрасывать isMobile в DOM при значении', () =>
      context.start(async () => {
        renderComponent({ value, isMobile: 1 });

        await wrap(enterEditMode());

        expect(getRender().querySelector('[isMobile]')).toBeTruthy();
      }));

    test('должен вызывать onFocus и onBlur поля', () =>
      context.start(async () => {
        const onFocus = vi.fn();
        const onBlur = vi.fn();

        renderComponent({ value, onFocus, onBlur });

        await wrap(enterEditMode());
        fireEvent.focus(getInput());
        fireEvent.blur(getInput());

        // onFocus вызывается и эффектом фокуса при входе в режим
        // редактирования, поэтому проверяем только сам факт вызова.
        expect(onFocus).toHaveBeenCalled();
        expect(onBlur).toHaveBeenCalledTimes(1);
      }));
  });

  describe('жизненный цикл', () => {
    test('должен обновить режим чтения при смене значения', () =>
      context.start(async () => {
        renderComponent({ value });
        expect(getRender().textContent).toContain('15.01.2020');

        renderComponent({ value: new Date(2021, 5, 7) });
        await wrap(tick());

        expect(getRender().textContent).toContain('07.06.2021');
      }));

    test('клик вне ячейки после размонтирования не должен вызывать ошибок', () =>
      context.start(async () => {
        renderComponent({ value });
        await wrap(enterEditMode());

        act(() => {
          root?.unmount();
        });
        root = null;
        rootContainer = null;

        expect(() => fireEvent.mouseDown(getOutside())).not.toThrow();
      }));
  });
});
