import { Heading, Stack } from '@carbon/react';
import styles from './PageLayout.module.scss';

type PageLayoutProps = React.PropsWithChildren<{
  title: string;
}>;

export const PageLayout: React.FC<PageLayoutProps> = ({ title, children }) => (
  <Stack gap={6} className={styles.page}>
    <Heading className={styles.title}>{title}</Heading>
    {children}
  </Stack>
);
