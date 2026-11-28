import classNames from 'classnames';
import styles from './MasterDetailLayout.module.scss';

type MasterDetailLayoutProps = {
  master: React.ReactNode;
  detail: React.ReactNode | undefined;
};

export const MasterDetailLayout: React.FC<MasterDetailLayoutProps> = ({
  master,
  detail,
}) => (
  <div className={classNames(styles.layout, detail && styles.withDetail)}>
    <div className={classNames(styles.pane, styles.master)}>{master}</div>
    {detail && (
      <div className={classNames(styles.pane, styles.detail)}>{detail}</div>
    )}
  </div>
);
