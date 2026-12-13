// A customer, instanced by ShiftManager at the door and walked to a slot.
import { node } from 'draum';
import { Customer } from '../scripts/customer.js';

export default node(Customer, { name: 'Customer' });