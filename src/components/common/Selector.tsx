import React, { memo, useEffect, useRef } from 'react';
import useToggle from '../../hooks/useToggle';
import '../../less/common/selector.less';
// import arrowLeft from '../../icons/arrow-left.svg';
import { t } from '../../translations/helper';
import ArrowRight from '../../icons/arrow-right.svg?component';

interface TVObject {
  text: string;
  value: string;
}

interface Props {
  className?: string;
  value: string;
  dataSource: TVObject[];
  handleValueChanged?: (value: string) => void;
}

const nullItem = {
  text: t('SELECT'),
  value: '',
};

const Selector: React.FC<Props> = (props: Props) => {
  const { className, dataSource, handleValueChanged, value } = props;
  const [showSelector, toggleSelectorStatus] = useToggle(false);

  const seletorElRef = useRef<HTMLDivElement>(null);

  let currentItem = nullItem;
  for (const d of dataSource) {
    if (d.value === value) {
      currentItem = d;
      break;
    }
  }

  // 点外面 / Esc 收起。监听随开合挂卸（旧实现用 once:true 一次性监听且无清理，
  // 打开后第一次任意点击就把监听消耗掉，偶发"展开后关不掉"；2026-12-12）
  useEffect(() => {
    if (!showSelector) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (!seletorElRef.current?.contains(event.target as Node)) {
        toggleSelectorStatus(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        toggleSelectorStatus(false);
      }
    };
    window.addEventListener('click', handleClickOutside, { capture: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleClickOutside, { capture: true });
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showSelector]);

  const handleItemClick = (item: TVObject) => {
    if (handleValueChanged) {
      handleValueChanged(item.value);
    }
    toggleSelectorStatus(false);
  };

  const handleCurrentValueClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    toggleSelectorStatus();
  };

  return (
    <div className={`selector-wrapper ${className ?? ''}`} ref={seletorElRef}>
      <div className={`current-value-container ${showSelector ? 'active' : ''}`} onClick={handleCurrentValueClick}>
        <span className="value-text">{currentItem.text}</span>
        <span className="arrow-text">
          <ArrowRight className="icon-img" />
        </span>
      </div>

      <div className={`items-wrapper ${showSelector ? '' : 'hidden'}`}>
        {dataSource.map((d) => {
          return (
            <div
              className={`item-container ${d.value === value ? 'selected' : ''}`}
              key={d.value}
              onClick={() => {
                handleItemClick(d);
              }}
            >
              {d.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default memo(Selector);
