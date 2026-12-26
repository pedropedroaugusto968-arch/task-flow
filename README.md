# TaskFlow

Quadro de tarefas e projetos da coleção APEX DEV. Aplicação local, com frontend responsivo, API REST e persistência SQLite.

## Recursos
- Quadro Kanban, indicadores, filtros e busca.
- Cadastro de projetos; criação, edição, avanço e exclusão de tarefas.
- Prioridades, prazo e descrição.
- Banco persistente criado automaticamente em `data/tasks.sqlite`.

## Executar
Requer Node.js 22.13+ (recomendado 24 LTS). Na pasta:
```sh
npm start
```
Abra http://localhost:3000. Não exige dependências npm externas.

## Testes
```sh
npm test
```

## API
| Método | Rota | Função |
|---|---|---|
| GET/POST | /api/projects | Listar/criar projetos |
| GET/POST | /api/tasks | Listar/criar tarefas |
| PUT/DELETE | /api/tasks/:id | Editar/excluir |

`public/` contém a interface, `server.js` contém API e banco, `test/` contém teste de integração. Projeto de portfólio para uso local; sem colaboração multiusuário.
