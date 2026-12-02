package br.ufscar.pescd.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Mud2 — parecer enviado ao aluno quando o plano de trabalho é reprovado. */
@Getter
@Setter
@NoArgsConstructor
public class RejectPlanFormDTO {

    @NotBlank(message = "O parecer é obrigatório.")
    private String parecer;
}
