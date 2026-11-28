import { Card } from '@ui5/webcomponents-react/Card';
import { CardHeader } from '@ui5/webcomponents-react/CardHeader';
import styles from './DashboardPanel.module.css';

type DashboardPanelProps = React.PropsWithChildren<{
  title: string;
  description: string;
}>;

export const DashboardPanel: React.FC<DashboardPanelProps> = ({
  title,
  description,
  children,
}) => (
  <Card
    className={styles.panel}
    accessibleName={title}
    header={<CardHeader titleText={title} subtitleText={description} />}
  >
    <div className={styles.content}>{children}</div>
  </Card>
);
