<?php

namespace Database\Seeders;

use App\Models\Announcement;
use App\Models\CommonArea;
use App\Models\Condominium;
use App\Models\Document;
use App\Models\MaintenanceOrder;
use App\Models\Reservation;
use App\Models\Ticket;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class Condo360Seeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $permissions = [
            'condominiums.switch',
            'announcements.view',
            'announcements.manage',
            'tickets.view',
            'tickets.create',
            'tickets.manage',
            'reservations.view',
            'reservations.create',
            'reservations.manage',
            'documents.view',
            'documents.manage',
            'maintenance.view',
            'maintenance.manage',
        ];

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        $adminRole = Role::findOrCreate('administradora', 'web');
        $adminRole->syncPermissions($permissions);

        $sindicoRole = Role::findOrCreate('sindico', 'web');
        $sindicoRole->syncPermissions([
            'announcements.view',
            'announcements.manage',
            'tickets.view',
            'tickets.create',
            'tickets.manage',
            'reservations.view',
            'reservations.create',
            'reservations.manage',
            'documents.view',
            'documents.manage',
            'maintenance.view',
            'maintenance.manage',
        ]);

        $moradorRole = Role::findOrCreate('morador', 'web');
        $moradorRole->syncPermissions([
            'announcements.view',
            'tickets.view',
            'tickets.create',
            'reservations.view',
            'reservations.create',
            'documents.view',
            'maintenance.view',
        ]);

        $aurora = Condominium::query()->firstOrCreate(
            ['code' => 'AUR-01'],
            ['name' => 'Residencial Aurora', 'city' => 'São Paulo - SP', 'units_count' => 96],
        );

        $horizonte = Condominium::query()->firstOrCreate(
            ['code' => 'HOR-02'],
            ['name' => 'Parque Horizonte', 'city' => 'Campinas - SP', 'units_count' => 64],
        );

        $unitA302 = Unit::query()->firstOrCreate(
            ['condominium_id' => $aurora->id, 'code' => 'Bloco A - 302'],
            ['block' => 'Bloco A', 'number' => '302'],
        );

        $unitB104 = Unit::query()->firstOrCreate(
            ['condominium_id' => $horizonte->id, 'code' => 'Torre B - 104'],
            ['block' => 'Torre B', 'number' => '104'],
        );

        $administradora = User::query()->updateOrCreate(
            ['email' => 'administradora@condo360.test'],
            [
                'name' => 'Carla Mendes',
                'password' => 'password',
                'condominium_id' => null,
                'unit_id' => null,
            ],
        );
        $administradora->syncRoles([$adminRole]);

        $sindico = User::query()->updateOrCreate(
            ['email' => 'sindico@condo360.test'],
            [
                'name' => 'Eduardo Silva',
                'password' => 'password',
                'condominium_id' => $aurora->id,
                'unit_id' => null,
            ],
        );
        $sindico->syncRoles([$sindicoRole]);

        $morador = User::query()->updateOrCreate(
            ['email' => 'morador@condo360.test'],
            [
                'name' => 'Marina Costa',
                'password' => 'password',
                'condominium_id' => $aurora->id,
                'unit_id' => $unitA302->id,
            ],
        );
        $morador->syncRoles([$moradorRole]);

        if (CommonArea::query()->count() === 0) {
            $salao = CommonArea::query()->create([
                'condominium_id' => $aurora->id,
                'name' => 'Salão de Festas',
                'capacity' => 60,
                'opening_hours' => '09:00 às 22:00',
                'description' => 'Espaço climatizado com cozinha de apoio e mobiliário completo.',
            ]);
            $churrasqueira = CommonArea::query()->create([
                'condominium_id' => $aurora->id,
                'name' => 'Churrasqueira Gourmet',
                'capacity' => 25,
                'opening_hours' => '10:00 às 21:00',
                'description' => 'Área coberta próxima à piscina com churrasqueira a gás.',
            ]);
            $gourmet = CommonArea::query()->create([
                'condominium_id' => $horizonte->id,
                'name' => 'Espaço Gourmet',
                'capacity' => 30,
                'opening_hours' => '10:00 às 22:00',
                'description' => 'Ambiente integrado com forno de pizza e vista para o jardim.',
            ]);

            Announcement::query()->create([
                'condominium_id' => $aurora->id,
                'author_id' => $sindico->id,
                'title' => 'Manutenção preventiva nos elevadores da Torre A',
                'body' => 'Na próxima quinta-feira, das 09h às 11h, realizaremos inspeção preventiva no elevador social.',
                'audience' => 'all',
                'pinned' => true,
            ]);
            Announcement::query()->create([
                'condominium_id' => $aurora->id,
                'author_id' => $administradora->id,
                'title' => 'Fechamento de balancete mensal — alinhamento interno',
                'body' => 'Revisar notas fiscais de jardinagem e portaria antes da publicação no portal.',
                'audience' => 'management',
                'pinned' => false,
            ]);
            Announcement::query()->create([
                'condominium_id' => $horizonte->id,
                'author_id' => $administradora->id,
                'title' => 'Assembleia geral ordinária — convocação',
                'body' => 'A pauta e o edital completo já estão disponíveis na aba Documentos.',
                'audience' => 'all',
                'pinned' => true,
            ]);

            Ticket::query()->create([
                'condominium_id' => $aurora->id,
                'author_id' => $morador->id,
                'unit_id' => $unitA302->id,
                'protocol' => 'CH-2026-0001',
                'title' => 'Lâmpada queimada no corredor do 3º andar',
                'category' => 'Elétrica',
                'priority' => 'media',
                'status' => 'aberto',
                'assignee_name' => 'Zeladoria',
                'description' => 'Luminária próxima ao elevador social do Bloco A está apagada desde ontem à noite.',
            ]);
            Ticket::query()->create([
                'condominium_id' => $aurora->id,
                'author_id' => $sindico->id,
                'unit_id' => null,
                'protocol' => 'CH-2026-0002',
                'title' => 'Sensor do portão da garagem falhando',
                'category' => 'Segurança',
                'priority' => 'alta',
                'status' => 'em_atendimento',
                'assignee_name' => 'TecPortões',
                'description' => 'Portão de entrada apresenta atraso na leitura de tag veicular em horários de pico.',
            ]);
            Ticket::query()->create([
                'condominium_id' => $horizonte->id,
                'author_id' => $administradora->id,
                'unit_id' => $unitB104->id,
                'protocol' => 'CH-2026-0003',
                'title' => 'Revisão de interfone na Torre B',
                'category' => 'Telecom',
                'priority' => 'baixa',
                'status' => 'resolvido',
                'assignee_name' => 'Equipe Predial',
                'description' => 'Interfone apresentava ruído intermitente; cabeamento substituído.',
            ]);

            Reservation::query()->create([
                'condominium_id' => $aurora->id,
                'common_area_id' => $salao->id,
                'user_id' => $morador->id,
                'reservation_date' => now()->addDays(5)->toDateString(),
                'time_slot' => '18:00 - 22:00',
                'status' => 'confirmada',
            ]);
            Reservation::query()->create([
                'condominium_id' => $aurora->id,
                'common_area_id' => $churrasqueira->id,
                'user_id' => $sindico->id,
                'reservation_date' => now()->addDays(9)->toDateString(),
                'time_slot' => '12:00 - 16:00',
                'status' => 'confirmada',
            ]);
            Reservation::query()->create([
                'condominium_id' => $horizonte->id,
                'common_area_id' => $gourmet->id,
                'user_id' => $administradora->id,
                'reservation_date' => now()->addDays(12)->toDateString(),
                'time_slot' => '19:00 - 22:00',
                'status' => 'confirmada',
            ]);

            Document::query()->create([
                'condominium_id' => $aurora->id,
                'title' => 'Regimento Interno Atualizado 2026',
                'category' => 'Normas',
                'visibility' => 'public',
                'summary' => 'Regras de convivência, horários de silêncio, mudanças e uso de áreas comuns.',
                'published_at' => now()->subDays(20)->toDateString(),
            ]);
            Document::query()->create([
                'condominium_id' => $aurora->id,
                'title' => 'Contrato de Manutenção de Elevadores',
                'category' => 'Contratos',
                'visibility' => 'management',
                'summary' => 'Documento restrito à gestão com cláusulas de SLA e reajuste anual.',
                'published_at' => now()->subDays(10)->toDateString(),
            ]);
            Document::query()->create([
                'condominium_id' => $horizonte->id,
                'title' => 'Ata da Assembleia Geral Extraordinária',
                'category' => 'Atas',
                'visibility' => 'public',
                'summary' => 'Aprovação do plano anual de manutenção preventiva e reserva de fundo.',
                'published_at' => now()->subDays(5)->toDateString(),
            ]);

            MaintenanceOrder::query()->create([
                'condominium_id' => $aurora->id,
                'type' => 'preventiva',
                'title' => 'Limpeza semestral das caixas d\'água',
                'description' => 'Higienização e análise microbiológica dos reservatórios superior e inferior.',
                'assignee_name' => 'Hidrotec Serviços',
                'due_date' => now()->addDays(7)->toDateString(),
                'status' => 'planejada',
                'is_public' => true,
            ]);
            MaintenanceOrder::query()->create([
                'condominium_id' => $aurora->id,
                'type' => 'corretiva',
                'title' => 'Calibração do motor do portão principal',
                'description' => 'Substituição de placa controladora e ajuste de fim de curso.',
                'assignee_name' => 'TecPortões',
                'due_date' => now()->addDays(2)->toDateString(),
                'status' => 'em_execucao',
                'is_public' => true,
            ]);
            MaintenanceOrder::query()->create([
                'condominium_id' => $aurora->id,
                'type' => 'preventiva',
                'title' => 'Inspeção interna do quadro de bombas',
                'description' => 'Verificação técnica restrita à gestão predial.',
                'assignee_name' => 'Engenharia Predial',
                'due_date' => now()->subDays(3)->toDateString(),
                'status' => 'concluida',
                'is_public' => false,
            ]);
        }
    }
}
