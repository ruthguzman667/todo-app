import { Router } from 'express';
import { body, param, query } from 'express-validator';
import auth from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as taskController from '../controllers/taskController.js';

const router = Router();
router.use(auth);

router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('filter').optional().isIn(['all', 'pending', 'completed']).withMessage('Filtro inválido'),
], validate, taskController.getTasks);

router.post('/', [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('El título debe tener entre 1 y 200 caracteres'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('La descripción no puede superar 1000 caracteres'),
  body('due_date')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Fecha inválida (usa YYYY-MM-DD)')
    .toDate(),
], validate, taskController.createTask);

router.put('/:id', [
  param('id').isInt({ min: 1 }).withMessage('ID inválido'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('El título debe tener entre 1 y 200 caracteres'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }),
  body('due_date')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Fecha inválida')
    .toDate(),
  body('completed')
    .optional()
    .isBoolean()
    .withMessage('completed debe ser true o false'),
], validate, taskController.updateTask);

router.patch('/:id/toggle', [
  param('id').isInt({ min: 1 }).withMessage('ID inválido'),
], validate, taskController.toggleTask);

router.delete('/:id', [
  param('id').isInt({ min: 1 }).withMessage('ID inválido'),
], validate, taskController.deleteTask);

export default router;