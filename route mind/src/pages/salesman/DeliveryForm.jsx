import { Package, User, Truck, Calendar, DollarSign, MapPin } from 'lucide-react';
import { useForm } from '../../hooks/useForm.js';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

/**
 * Form for creating or editing a delivery.
 * @param {object} props - Component props.
 * @param {function} props.onSubmit - Callback function to handle form submission.
 * @param {function} props.onCancel - Callback function to handle form cancellation.
 * @param {object} [props.initialData] - Initial data for editing a delivery.
 */
export default function DeliveryForm({ onSubmit, onCancel, initialData = {} }) {
  const { values, handleChange, handleSubmit } = useForm(
    initialData || {
      customer: '',
      driver: '',
      date: new Date().toISOString().split('T')[0], // Default to today
      amount: '',
      origin: '',
      destination: '',
    },
    onSubmit
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Customer Name"
          name="customer"
          value={values.customer}
          onChange={handleChange}
          icon={User}
          placeholder="e.g., Apex Retailers"
          required
        />
        <Input
          label="Assign Driver"
          name="driver"
          value={values.driver}
          onChange={handleChange}
          icon={Truck}
          placeholder="e.g., Rahul Sharma"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Scheduled Date"
          name="date"
          type="date"
          value={values.date}
          onChange={handleChange}
          icon={Calendar}
          required
        />
        <Input
          label="Delivery Amount (₹)"
          name="amount"
          type="number"
          value={values.amount}
          onChange={handleChange}
          icon={DollarSign}
          placeholder="e.g., 15000"
          required
        />
      </div>
      <Input label="Origin Address" name="origin" value={values.origin} onChange={handleChange} icon={MapPin} placeholder="e.g., Warehouse A, Gurugram" required />
      <Input label="Destination Address" name="destination" value={values.destination} onChange={handleChange} icon={MapPin} placeholder="e.g., MG Road, Sector 14, Gurugram" required />

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary">Create Delivery</Button>
      </div>
    </form>
  );
}