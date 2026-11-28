import { SplitterElement } from '@ui5/webcomponents-react/SplitterElement';
import { SplitterLayout } from '@ui5/webcomponents-react/SplitterLayout';
import classNames from 'classnames';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { MEDIA_QUERY } from '../../utils/mediaQueries';
import styles from './MasterDetailLayout.module.css';

const FULL_SIZE = '100%';
const MASTER_SIZE_NEXT_TO_DETAIL = '45%';
const REMAINING_SIZE = '0px';
const MASTER_MIN_SIZE_PX = 220;
const DETAIL_MIN_SIZE_PX = 400;

type MasterDetailLayoutProps = {
  master: React.ReactNode;
  detail: React.ReactNode | undefined;
};

export const MasterDetailLayout: React.FC<MasterDetailLayoutProps> = ({
  master,
  detail,
}) => {
  const isCompact = useMediaQuery(MEDIA_QUERY.belowLarge);
  const hasDetail = detail !== undefined && detail !== null;
  const isSplit = hasDetail && !isCompact;
  const isMasterHidden = hasDetail && isCompact;

  return (
    <SplitterLayout
      className={styles.layout}
      options={{
        resetOnSizeChange: true,
        resetOnCustomDepsChange: [hasDetail, isCompact],
      }}
    >
      <SplitterElement
        key="master"
        className={classNames(isMasterHidden && styles.hidden)}
        size={isSplit ? MASTER_SIZE_NEXT_TO_DETAIL : FULL_SIZE}
        minSize={isSplit ? MASTER_MIN_SIZE_PX : 0}
        resizable={isSplit}
      >
        <div className={styles.pane} hidden={isMasterHidden}>
          {master}
        </div>
      </SplitterElement>
      {hasDetail && (
        <SplitterElement
          key="detail"
          className={styles.detail}
          size={REMAINING_SIZE}
          minSize={isCompact ? 0 : DETAIL_MIN_SIZE_PX}
        >
          <div className={styles.pane}>{detail}</div>
        </SplitterElement>
      )}
    </SplitterLayout>
  );
};
