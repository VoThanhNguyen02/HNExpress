import PrimaryButton from "../../../components/ui/Button/PrimaryButton";

const PageHeader = ({ title, description, actionLabel, onAction }) => {
  return (
    <div className="page-heading">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      {actionLabel &&
        <PrimaryButton onClick={onAction}>
          + {actionLabel}
        </PrimaryButton>
      }
    </div>
  )
};

export default PageHeader
