import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ModalBody, ModalFooter, ModalHeader } from "@carbon/react";
import { showSnackbar } from "@openmrs/esm-framework";
import {
  changeAppointmentStatus,
  usePatientAppointments,
} from "./patient-appointments.resource";

interface CancelAppointmentModalProps {
  closeCancelModal: () => void;
  appointmentUuid: string;
  patientUuid: string;
}

const CancelAppointmentModal: React.FC<CancelAppointmentModalProps> = ({
  closeCancelModal,
  appointmentUuid,
  patientUuid,
}) => {
  const { t } = useTranslation();
  const { mutate: mutatePatientAppointments } =
    usePatientAppointments(patientUuid);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCancelAppointment = async () => {
    setIsSubmitting(true);

    try {
      await changeAppointmentStatus("Cancelled", appointmentUuid);
      await mutatePatientAppointments();

      closeCancelModal();
      showSnackbar({
        isLowContrast: true,
        kind: "success",
        subtitle: t(
          "appointmentCancelledSuccessfully",
          "Appointment cancelled successfully",
        ),
        title: t("appointmentCancelled", "Appointment cancelled"),
      });
    } catch (error) {
      showSnackbar({
        title: t("appointmentCancelError", "Error cancelling appointment"),
        kind: "error",
        isLowContrast: true,
        subtitle:
          error?.message || t("unknownError", "An unknown error occurred"),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <ModalHeader
        closeModal={closeCancelModal}
        title={t("cancelAppointment", "Cancel appointment")}
      />
      <ModalBody>
        <p>
          {t(
            "cancelAppointmentModalConfirmationText",
            "Are you sure you want to cancel this appointment?",
          )}
        </p>
      </ModalBody>
      <ModalFooter>
        <Button kind="secondary" onClick={closeCancelModal}>
          {t("discard", "Discard")}
        </Button>
        <Button
          kind="danger"
          onClick={handleCancelAppointment}
          disabled={isSubmitting}
        >
          {isSubmitting
            ? t("cancelling", "Cancelling...")
            : t("cancelAppointment", "Cancel appointment")}
        </Button>
      </ModalFooter>
    </div>
  );
};

export default CancelAppointmentModal;
