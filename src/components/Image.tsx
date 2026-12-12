import { showPreviewImageDialog } from './PreviewImageDialog';
import ImageSvg from '../icons/image.svg?component';
import { t } from '../translations/helper';
import '../less/image.less';
import React, { useEffect, useRef, useState } from 'react';

interface Props {
  imgUrl: string;
  className?: string;
  alt: string;
  referrerPolicy?: 'no-referrer';
  filepath?: string;
  style?: React.CSSProperties;
  allImages?: Array<{
    src: string;
    filepath?: string;
  }>;
  index?: number;
}

const Image: React.FC<Props> = (props: Props) => {
  const { className, imgUrl, alt, referrerPolicy, filepath, allImages, index } = props;
  // 加载态：未加载好时显示骨架占位（底色 + 流光），加载完成/失败后撤除；换图重置
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'error'>('loading');
  const imgRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    setLoadState('loading');
    // 缓存命中的图片可能不再触发 load/error：挂载后按 complete 兜底判定
    const el = imgRef.current;
    if (el?.complete) {
      setLoadState(el.naturalWidth > 0 ? 'loaded' : 'error');
    }
  }, [imgUrl]);

  const handleImageClick = () => {
    if (allImages && typeof index === 'number') {
      showPreviewImageDialog(imgUrl, filepath, allImages, index);
    } else {
      showPreviewImageDialog(imgUrl, filepath);
    }
  };

  const loadClass = loadState === 'loading' ? ' is-loading' : loadState === 'error' ? ' is-error' : '';

  return (
    <div className={'image-container ' + (className ?? '') + loadClass} onClick={handleImageClick} style={props.style}>
      <img
        ref={imgRef}
        src={imgUrl}
        alt={alt}
        decoding="async"
        loading="lazy"
        referrerPolicy={referrerPolicy}
        style={{width: '100%', height: '100%', objectFit: 'cover'}}
        onLoad={() => setLoadState('loaded')}
        onError={() => setLoadState('error')}
      />
      {loadState === 'loading' && (
        // 加载中：骨架流光之上放一枚淡图钉，让"在加载"一眼可读
        <span className="image-placeholder" aria-hidden="true">
          <ImageSvg className="image-placeholder-icon" />
        </span>
      )}
      {loadState === 'error' && <span className="image-placeholder">{t('Image load failed')}</span>}
    </div>
  );
};

export default Image;
