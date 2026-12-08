import { scope } from '../../../theme/scope';
import { pillClass } from './pill.css';

export type PillProps = {
  text: string;
};

export const Pill = ({ text }: PillProps) => {
  return (
    <div {...scope} className={pillClass}>
      {text}
    </div>
  );
};
