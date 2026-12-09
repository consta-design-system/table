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
import { describe, expect, test, vi } from 'vitest';

import { cnDataCell } from '##/components/DataCell';

import { cnDatePickerCell, DatePickerCell } from '../DatePickerCell';

createRoot();
clearStack();

/**
 * testId - идентификатор data-testid, используемый для поиска компонента в тестах.
 */
const testId = cnDatePickerCell();

type AttachmentProps = React.ComponentProps<typeof DatePickerCell>;

const renderComponent = (props: AttachmentProps) => {
  const root = ReactDOM.createRoot(
    document.querySelector(`*[data-test-block=${testRootId()}]`)!,
  );

  act(() => {
    root.render(
      <reatomContext.Provider value={top()}>
        <Theme preset={presetGpnDefault}>
          <DatePickerCell data-testid={testId} {...props} />
        </Theme>
      </reatomContext.Provider>,
    );
  });
};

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

const getOutside = () =>
  document.querySelector(
    `*[data-test-block=${testOutsideId()}]`,
  ) as HTMLDivElement;

/** Переключает ячейку в режим редактирования двойным кликом. */
const enterEditMode = async () => {
  fireEvent.doubleClick(getRender());
  await wrap(tick());
};

const value = new Date(2020, 0, 15);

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
        renderComponentRaw({ value, type: 'date-time' });

        expect(getRender().textContent).toContain('15.01.2020');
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
  });
});
