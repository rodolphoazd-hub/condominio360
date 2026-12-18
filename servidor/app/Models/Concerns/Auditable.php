<?php

namespace App\Models\Concerns;

use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Support\Str;

trait Auditable
{
    /**
     * @var array<string, string>
     */
    private const FIELD_LABELS = [
        'name' => 'nome',
        'title' => 'título',
        'body' => 'conteúdo',
        'description' => 'descrição',
        'summary' => 'resumo',
        'status' => 'status',
        'category' => 'categoria',
        'email' => 'e-mail',
        'phone' => 'telefone',
        'whatsapp' => 'WhatsApp',
        'document' => 'documento',
        'contact_name' => 'contato',
        'role_title' => 'cargo',
        'shift' => 'turno',
        'hired_at' => 'admissão',
        'notes' => 'observações',
        'hours' => 'horário',
        'is_emergency' => 'emergência',
        'plate' => 'placa',
        'model' => 'modelo',
        'brand' => 'marca',
        'color' => 'cor',
        'parking_spot' => 'vaga',
        'block' => 'bloco',
        'number' => 'número',
        'code' => 'código',
        'capacity' => 'capacidade',
        'opening_hours' => 'horário de funcionamento',
        'is_public' => 'visibilidade',
        'pinned' => 'fixado',
        'priority' => 'prioridade',
        'assignee_name' => 'responsável',
        'management_response' => 'resposta da gestão',
        'management_notes' => 'observações da gestão',
        'reservation_date' => 'data da reserva',
        'time_slot' => 'horário',
        'move_date' => 'data da mudança',
        'type' => 'tipo',
        'vaccinated' => 'vacinado',
        'size' => 'porte',
        'species' => 'espécie',
        'breed' => 'raça',
        'due_date' => 'prazo',
        'protocol' => 'protocolo',
        'location' => 'local',
        'occurred_at' => 'data da ocorrência',
        'visibility' => 'visibilidade',
        'published_at' => 'publicação',
        'target_type' => 'público-alvo',
        'target_blocks' => 'blocos-alvo',
        'target_roles' => 'perfis-alvo',
        'channels' => 'canais',
        'scheduled_at' => 'agendamento',
        'require_read_confirmation' => 'confirmação de leitura',
        'condominium_id' => 'condomínio',
        'unit_id' => 'unidade',
        'user_id' => 'usuário',
        'common_area_id' => 'área comum',
    ];

    public static function bootAuditable(): void
    {
        static::created(function (self $model): void {
            $model->recordAudit('created');
        });

        static::updated(function (self $model): void {
            $model->recordAudit('updated', $model->getChanges());
        });

        static::deleted(function (self $model): void {
            $model->recordAudit('deleted');
        });
    }

    /**
     * @param  array<string, mixed>  $changes
     */
    protected function recordAudit(string $event, array $changes = []): void
    {
        $context = $this->auditContext();

        AuditLogger::record(
            user: $this->auditActor(),
            module: $context['module'],
            action: Str::snake(class_basename($this)).'.'.$event,
            description: $this->auditDescription($event, $context, $changes),
            condominiumId: $this->auditCondominiumId(),
            request: request(),
            targetType: $this->getMorphClass(),
            targetId: (int) $this->getKey(),
            metadata: $event === 'updated' ? $this->auditMetadata($changes) : null,
        );
    }

    /**
     * @return array{module: string, label: string, identifier: string|null}
     */
    protected function auditContext(): array
    {
        return match (class_basename($this)) {
            'Announcement' => ['module' => 'Comunicação', 'label' => 'comunicado', 'identifier' => $this->stringAttribute('title')],
            'CommonArea' => ['module' => 'Matriz', 'label' => 'área comum', 'identifier' => $this->stringAttribute('name')],
            'Document' => ['module' => 'Documentos', 'label' => 'documento', 'identifier' => $this->stringAttribute('title')],
            'Employee' => ['module' => 'Funcionários', 'label' => 'funcionário', 'identifier' => $this->stringAttribute('name')],
            'MaintenanceOrder' => ['module' => 'Manutenção', 'label' => 'ordem de manutenção', 'identifier' => $this->stringAttribute('title')],
            'MoveRequest' => ['module' => 'Mudanças', 'label' => 'solicitação de mudança', 'identifier' => '#'.$this->getKey()],
            'Occurrence' => ['module' => 'Ocorrências', 'label' => 'ocorrência', 'identifier' => $this->stringAttribute('protocol')],
            'Pet' => ['module' => 'Pets', 'label' => 'pet', 'identifier' => $this->stringAttribute('name')],
            'Reservation' => ['module' => 'Reservas', 'label' => 'reserva', 'identifier' => '#'.$this->getKey()],
            'Supplier' => ['module' => 'Fornecedores', 'label' => 'fornecedor', 'identifier' => $this->stringAttribute('name')],
            'Ticket' => ['module' => 'Chamados', 'label' => 'chamado', 'identifier' => $this->stringAttribute('protocol')],
            'Unit' => ['module' => 'Unidades', 'label' => 'unidade', 'identifier' => $this->stringAttribute('code')],
            'UsefulContact' => ['module' => 'Telefones úteis', 'label' => 'telefone útil', 'identifier' => $this->stringAttribute('name')],
            'Vehicle' => ['module' => 'Veículos', 'label' => 'veículo', 'identifier' => $this->vehicleIdentifier()],
            default => ['module' => 'Sistema', 'label' => Str::headline(class_basename($this)), 'identifier' => '#'.$this->getKey()],
        };
    }

    /**
     * @param  array{module: string, label: string, identifier: string|null}  $context
     * @param  array<string, mixed>  $changes
     */
    protected function auditDescription(string $event, array $context, array $changes): string
    {
        $verb = match ($event) {
            'created' => 'criado',
            'updated' => 'atualizado',
            'deleted' => 'removido',
            default => 'alterado',
        };

        $identifier = $context['identifier'] !== null ? ' '.$context['identifier'] : '';
        $description = "Cadastro de {$context['label']}{$identifier} {$verb}.";

        if ($event === 'updated') {
            $fields = $this->auditChangedFields($changes);

            if ($fields !== []) {
                $description .= ' Campos alterados: '.implode(', ', $fields).'.';
            }
        }

        return Str::limit($description, 500, '');
    }

    /**
     * @param  array<string, mixed>  $changes
     * @return array{changed_fields: list<string>, changed_labels: list<string>}|null
     */
    protected function auditMetadata(array $changes): ?array
    {
        $fields = $this->auditChangedFields($changes);

        if ($fields === []) {
            return null;
        }

        return [
            'changed_fields' => $fields,
            'changed_labels' => array_map(
                fn (string $field): string => self::FIELD_LABELS[$field] ?? $field,
                $fields,
            ),
        ];
    }

    /**
     * @param  array<string, mixed>  $changes
     * @return list<string>
     */
    protected function auditChangedFields(array $changes): array
    {
        $ignored = [
            'id',
            'created_at',
            'updated_at',
            'password',
            'remember_token',
            'two_factor_secret',
            'two_factor_email_code',
            'two_factor_email_expires_at',
        ];

        return array_values(array_diff(array_keys($changes), $ignored));
    }

    protected function auditActor(): ?User
    {
        $actor = auth()->user();

        if ($actor instanceof User) {
            return $actor;
        }

        $actor = request()->user();

        return $actor instanceof User ? $actor : null;
    }

    protected function auditCondominiumId(): ?int
    {
        $condominiumId = $this->getAttribute('condominium_id');

        return $condominiumId !== null ? (int) $condominiumId : null;
    }

    private function stringAttribute(string $key): ?string
    {
        $value = $this->getAttribute($key);

        if (! is_scalar($value)) {
            return null;
        }

        $value = trim((string) $value);

        return $value !== '' ? $value : null;
    }

    private function vehicleIdentifier(): string
    {
        $model = $this->stringAttribute('model');
        $plate = $this->stringAttribute('plate');

        $parts = array_values(array_filter([$model, $plate !== null ? "({$plate})" : null]));

        return $parts !== [] ? implode(' ', $parts) : '#'.$this->getKey();
    }
}
