import { Heading, Section, Stack } from '@carbon/react';
import styles from './DashboardPanel.module.scss';

type DashboardPanelProps = React.PropsWithChildren<{
  title: string;
  description: string;
}>;

export const DashboardPanel: React.FC<DashboardPanelProps> = ({
  title,
  description,
  children,
}) => (
  <Section as="section" aria-label={title} className={styles.panel}>
    <Stack gap={5}>
      <div>
        <Heading className={styles.title}>{title}</Heading>
        <p className={styles.description}>{description}</p>
      </div>
      {children}
    </Stack>
  </Section>
);
