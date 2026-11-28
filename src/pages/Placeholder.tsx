
import { Construction } from "lucide-react";

interface PlaceholderProps {
  title: string;
  description: string;
}

export default function Placeholder({
  title,
  description,
}: PlaceholderProps) {
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">COMPLETIONIST</span>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>

      <div className="empty-state">
        <Construction size={48} />
        <h2>Moduł w przygotowaniu</h2>
        <p>
          Ta funkcjonalność zostanie dodana
          w kolejnych etapach projektu.
        </p>
      </div>
    </div>
  );
}
